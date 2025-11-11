import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "@/App";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { ArrowLeft, Download, Star, Package, Info } from "lucide-react";
import { Button } from "@/components/ui/button";

const AppDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, API } = useContext(AuthContext);
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAppDetail();
  }, [id]);

  const fetchAppDetail = async () => {
    try {
      const response = await axios.get(`${API}/apps/${id}`);
      setApp(response.data);
    } catch (error) {
      toast.error("Gagal memuat detail aplikasi");
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      const response = await axios.get(`${API}/apps/download/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", app.file_name);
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!app) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Button
            data-testid="back-button"
            onClick={() => navigate("/")}
            variant="ghost"
            className="-ml-2 text-blue-500 hover:text-blue-600"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Kembali
          </Button>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-200">
          {/* App Header */}
          <div className="flex items-start gap-6 mb-8 pb-8 border-b border-gray-200">
            <div className="w-28 h-28 bg-gradient-to-br from-blue-400 to-blue-600 rounded-3xl flex items-center justify-center flex-shrink-0 shadow-lg">
              {app.icon_url ? (
                <img
                  src={app.icon_url}
                  alt={app.name}
                  className="w-full h-full rounded-3xl object-cover"
                />
              ) : (
                <Package className="w-14 h-14 text-white" />
              )}
            </div>

            <div className="flex-1">
              <h1 className="text-3xl font-semibold text-gray-900 mb-2">
                {app.name}
              </h1>
              <p className="text-base text-gray-600 mb-3">{app.developer_info}</p>
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center gap-1">
                  <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                  <span className="text-base font-semibold text-gray-900">
                    {app.rating.toFixed(1)}
                  </span>
                </div>
                <span className="text-gray-300">|</span>
                <span className="text-sm text-gray-600 capitalize">
                  {app.category}
                </span>
              </div>

              <Button
                data-testid="download-app-button"
                onClick={handleDownload}
                className="bg-blue-500 hover:bg-blue-600 text-white rounded-full h-11 px-8 font-medium text-base"
              >
                <Download className="w-5 h-5 mr-2" />
                Download
              </Button>
            </div>
          </div>

          {/* App Info */}
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Info className="w-5 h-5" />
                Deskripsi
              </h2>
              <p className="text-base text-gray-700 leading-relaxed">
                {app.description}
              </p>
            </div>

            {/* Metadata */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-gray-200">
              <div>
                <p className="text-sm text-gray-500 mb-1">Versi</p>
                <p className="text-base font-semibold text-gray-900">
                  {app.version}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Ukuran</p>
                <p className="text-base font-semibold text-gray-900">
                  {formatFileSize(app.file_size)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Kategori</p>
                <p className="text-base font-semibold text-gray-900 capitalize">
                  {app.category}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Rating</p>
                <p className="text-base font-semibold text-gray-900">
                  {app.rating.toFixed(1)} / 5.0
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AppDetailPage;
