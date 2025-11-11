import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "@/App";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import {
  Search,
  Download,
  User,
  LogOut,
  Upload,
  Star,
  Package,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const StorePage = () => {
  const { user, token, logout, API } = useContext(AuthContext);
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [filteredApps, setFilteredApps] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApps();
    fetchCategories();
  }, []);

  useEffect(() => {
    filterApps();
  }, [searchQuery, selectedCategory, apps]);

  const fetchApps = async () => {
    try {
      const response = await axios.get(`${API}/apps`);
      setApps(response.data);
      setFilteredApps(response.data);
    } catch (error) {
      toast.error("Gagal memuat aplikasi");
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(["all", ...response.data.categories]);
    } catch (error) {
      console.error("Failed to fetch categories");
    }
  };

  const filterApps = () => {
    let filtered = apps;

    if (selectedCategory !== "all") {
      filtered = filtered.filter((app) => app.category === selectedCategory);
    }

    if (searchQuery) {
      filtered = filtered.filter((app) =>
        app.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredApps(filtered);
  };

  const handleDownload = async (appId, fileName) => {
    try {
      const response = await axios.get(`${API}/apps/download/${appId}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Download dimulai!");
    } catch (error) {
      toast.error("Gagal mendownload aplikasi");
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-500 rounded-2xl flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-semibold text-gray-900">App Store</h1>
            </div>

            <div className="flex items-center gap-4">
              {user.role === "admin" && (
                <Button
                  data-testid="admin-dashboard-button"
                  onClick={() => navigate("/admin")}
                  className="bg-blue-500 hover:bg-blue-600 text-white rounded-full h-10 px-6 font-medium"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload App
                </Button>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger data-testid="user-menu-trigger" asChild>
                  <button className="flex items-center gap-2 hover:opacity-80">
                    <Avatar className="w-9 h-9">
                      <AvatarFallback className="bg-gray-200 text-gray-700 font-medium">
                        {user.email[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-3 py-2 border-b">
                    <p className="text-sm font-medium text-gray-900">{user.email}</p>
                    <p className="text-xs text-gray-500 capitalize">{user.role}</p>
                  </div>
                  <DropdownMenuItem
                    data-testid="logout-button"
                    onClick={logout}
                    className="text-red-600 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Keluar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search & Filter */}
        <div className="mb-8">
          <div className="relative mb-6">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              data-testid="search-input"
              type="text"
              placeholder="Cari aplikasi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-12 pl-12 bg-white border-gray-300 rounded-full text-base"
            />
          </div>

          {/* Categories */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            {categories.map((category) => (
              <button
                key={category}
                data-testid={`category-${category}-button`}
                onClick={() => setSelectedCategory(category)}
                className={`px-5 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
                  selectedCategory === category
                    ? "bg-blue-500 text-white"
                    : "bg-white text-gray-700 border border-gray-300 hover:border-blue-400"
                }`}
              >
                {category === "all" ? "Semua" : category}
              </button>
            ))}
          </div>
        </div>

        {/* Apps Grid */}
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="text-center py-16">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">Tidak ada aplikasi ditemukan</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredApps.map((app) => (
              <div
                key={app.id}
                data-testid={`app-card-${app.id}`}
                className="app-card bg-white rounded-2xl p-5 shadow-sm border border-gray-200 cursor-pointer"
                onClick={() => navigate(`/app/${app.id}`)}
              >
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-md">
                    {app.icon_url ? (
                      <img
                        src={app.icon_url}
                        alt={app.name}
                        className="w-full h-full rounded-2xl object-cover"
                      />
                    ) : (
                      <Package className="w-8 h-8 text-white" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 text-base truncate mb-1">
                      {app.name}
                    </h3>
                    <p className="text-sm text-gray-500 truncate">
                      {app.developer_info}
                    </p>
                    <div className="flex items-center gap-1 mt-1">
                      <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                      <span className="text-sm font-medium text-gray-700">
                        {app.rating.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                  {app.description}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <div>
                    <p className="text-xs text-gray-500">v{app.version}</p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(app.file_size)}
                    </p>
                  </div>
                  <Button
                    data-testid={`download-button-${app.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownload(app.id, app.file_name);
                    }}
                    className="bg-blue-500 hover:bg-blue-600 text-white rounded-full h-9 px-4 text-sm font-medium"
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Download
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default StorePage;
