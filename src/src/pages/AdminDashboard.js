import React, { useState, useContext, useEffect } from "react";
import { AuthContext } from "@/App";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import {
  ArrowLeft,
  Upload,
  X,
  Package,
  Trash2,
  CheckCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const AdminDashboard = () => {
  const { token, API } = useContext(AuthContext);
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    version: "",
    category: "",
    developer_info: "",
    rating: 4.5,
  });
  const [appFile, setAppFile] = useState(null);
  const [iconFile, setIconFile] = useState(null);

  useEffect(() => {
    fetchApps();
  }, []);

  const fetchApps = async () => {
    try {
      const response = await axios.get(`${API}/apps`);
      setApps(response.data);
    } catch (error) {
      toast.error("Gagal memuat aplikasi");
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAppFile(file);
    }
  };

  const handleIconChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setIconFile(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!appFile) {
      toast.error("Pilih file aplikasi untuk diupload");
      return;
    }

    setUploading(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("name", formData.name);
      formDataToSend.append("description", formData.description);
      formDataToSend.append("version", formData.version);
      formDataToSend.append("category", formData.category);
      formDataToSend.append("developer_info", formData.developer_info);
      formDataToSend.append("rating", formData.rating);
      formDataToSend.append("file", appFile);
      if (iconFile) {
        formDataToSend.append("icon", iconFile);
      }

      await axios.post(`${API}/apps/upload`, formDataToSend, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      toast.success("Aplikasi berhasil diupload!");
      setFormData({
        name: "",
        description: "",
        version: "",
        category: "",
        developer_info: "",
        rating: 4.5,
      });
      setAppFile(null);
      setIconFile(null);
      fetchApps();
    } catch (error) {
      toast.error(
        error.response?.data?.detail || "Gagal mengupload aplikasi"
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (appId) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus aplikasi ini?")) {
      return;
    }

    try {
      await axios.delete(`${API}/apps/${appId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Aplikasi berhasil dihapus");
      fetchApps();
    } catch (error) {
      toast.error("Gagal menghapus aplikasi");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                data-testid="back-to-store-button"
                onClick={() => navigate("/")}
                variant="ghost"
                className="-ml-2 text-blue-500 hover:text-blue-600"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Kembali ke Store
              </Button>
            </div>
            <h1 className="text-2xl font-semibold text-gray-900">
              Admin Dashboard
            </h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upload Form */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Upload Aplikasi Baru
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name" className="text-sm font-medium">
                  Nama Aplikasi *
                </Label>
                <Input
                  data-testid="app-name-input"
                  id="name"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className="mt-1.5 h-10 bg-white border-gray-300"
                  placeholder="Contoh: WhatsApp"
                />
              </div>

              <div>
                <Label htmlFor="description" className="text-sm font-medium">
                  Deskripsi *
                </Label>
                <Textarea
                  data-testid="app-description-input"
                  id="description"
                  name="description"
                  required
                  value={formData.description}
                  onChange={handleChange}
                  className="mt-1.5 bg-white border-gray-300 min-h-24"
                  placeholder="Deskripsi aplikasi..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="version" className="text-sm font-medium">
                    Versi *
                  </Label>
                  <Input
                    data-testid="app-version-input"
                    id="version"
                    name="version"
                    required
                    value={formData.version}
                    onChange={handleChange}
                    className="mt-1.5 h-10 bg-white border-gray-300"
                    placeholder="1.0.0"
                  />
                </div>

                <div>
                  <Label htmlFor="category" className="text-sm font-medium">
                    Kategori *
                  </Label>
                  <Input
                    data-testid="app-category-input"
                    id="category"
                    name="category"
                    required
                    value={formData.category}
                    onChange={handleChange}
                    className="mt-1.5 h-10 bg-white border-gray-300"
                    placeholder="Social, Game, etc"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="developer_info" className="text-sm font-medium">
                  Developer *
                </Label>
                <Input
                  data-testid="app-developer-input"
                  id="developer_info"
                  name="developer_info"
                  required
                  value={formData.developer_info}
                  onChange={handleChange}
                  className="mt-1.5 h-10 bg-white border-gray-300"
                  placeholder="Nama developer"
                />
              </div>

              <div>
                <Label htmlFor="rating" className="text-sm font-medium">
                  Rating (0-5)
                </Label>
                <Input
                  data-testid="app-rating-input"
                  id="rating"
                  name="rating"
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  value={formData.rating}
                  onChange={handleChange}
                  className="mt-1.5 h-10 bg-white border-gray-300"
                />
              </div>

              <div>
                <Label htmlFor="icon" className="text-sm font-medium">
                  Icon Aplikasi (opsional)
                </Label>
                <Input
                  data-testid="app-icon-input"
                  id="icon"
                  type="file"
                  accept="image/*"
                  onChange={handleIconChange}
                  className="mt-1.5 h-10 bg-white border-gray-300"
                />
                {iconFile && (
                  <p className="text-sm text-gray-600 mt-1 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    {iconFile.name}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="file" className="text-sm font-medium">
                  File Aplikasi *
                </Label>
                <Input
                  data-testid="app-file-input"
                  id="file"
                  type="file"
                  required
                  onChange={handleFileChange}
                  className="mt-1.5 h-10 bg-white border-gray-300"
                />
                {appFile && (
                  <p className="text-sm text-gray-600 mt-1 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    {appFile.name} ({(appFile.size / (1024 * 1024)).toFixed(2)} MB)
                  </p>
                )}
              </div>

              <Button
                data-testid="upload-submit-button"
                type="submit"
                disabled={uploading}
                className="w-full h-11 bg-blue-500 hover:bg-blue-600 text-white rounded-full font-medium"
              >
                {uploading ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Mengupload...</span>
                  </div>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Aplikasi
                  </>
                )}
              </Button>
            </form>
          </div>

          {/* Apps List */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center gap-2">
              <Package className="w-5 h-5" />
              Aplikasi Terdaftar ({apps.length})
            </h2>

            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {apps.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  Belum ada aplikasi
                </p>
              ) : (
                apps.map((app) => (
                  <div
                    key={app.id}
                    data-testid={`admin-app-item-${app.id}`}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-blue-400 hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Package className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 text-sm truncate">
                          {app.name}
                        </h3>
                        <p className="text-xs text-gray-500">v{app.version}</p>
                      </div>
                    </div>
                    <Button
                      data-testid={`delete-app-button-${app.id}`}
                      onClick={() => handleDelete(app.id)}
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
