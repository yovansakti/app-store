import React, { useContext } from "react";
import { AuthContext } from "@/App";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, User, Mail, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

const ProfilePage = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Button
            onClick={() => navigate("/")}
            variant="ghost"
            className="-ml-2 text-blue-500 hover:text-blue-600"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Kembali
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-200">
          <h1 className="text-2xl font-semibold text-gray-900 mb-6">
            Profil Pengguna
          </h1>

          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
              <Mail className="w-5 h-5 text-gray-500" />
              <div>
                <p className="text-sm text-gray-500">Email</p>
                <p className="font-medium text-gray-900">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
              <Shield className="w-5 h-5 text-gray-500" />
              <div>
                <p className="text-sm text-gray-500">Role</p>
                <p className="font-medium text-gray-900 capitalize">{user.role}</p>
              </div>
            </div>
          </div>

          <Button
            onClick={logout}
            className="mt-6 w-full bg-red-500 hover:bg-red-600 text-white rounded-full h-11 font-medium"
          >
            Keluar
          </Button>
        </div>
      </main>
    </div>
  );
};

export default ProfilePage;
