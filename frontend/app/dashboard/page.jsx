"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [files, setFiles] = useState([]);
  const [folders, setFolders] = useState([]);
  const [currentFolder, setCurrentFolder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showTrash, setShowTrash] = useState(false);
  const [trashFiles, setTrashFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    if (userData) setUser(JSON.parse(userData));

    fetchFiles(token);
    fetchFolders();
  }, []);

  // ================= FETCH =================
  const fetchFiles = async (token) => {
    const res = await fetch("http://localhost:5000/api/files", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setFiles(data);
    setLoading(false);
  };

  const fetchTrash = async () => {
    const res = await fetch("http://localhost:5000/api/files/trash", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });
    const data = await res.json();
    setTrashFiles(data);
  };

  const fetchFolders = async () => {
    const res = await fetch("http://localhost:5000/api/folders", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });
    const data = await res.json();
    setFolders(data);
  };

  // ================= UTIL =================
  const getFileIcon = (name) => {
    if (!name) return "📄";
    const ext = name.split(".").pop().toLowerCase();

    if (["png", "jpg", "jpeg", "gif"].includes(ext)) return "🖼️";
    if (["mp4", "mkv", "avi"].includes(ext)) return "🎬";
    if (["pdf"].includes(ext)) return "📕";

    return "📄";
  };

  const downloadFile = (id) => {
    const token = localStorage.getItem("token");

    window.open(
      `http://localhost:5000/api/files/download/${id}?token=${token}`,
      "_blank"
    );
  };

  // ================= CREATE FOLDER =================
  const createFolder = async () => {
    const name = prompt("Enter folder name");
    if (!name) return;

    await fetch("http://localhost:5000/api/folders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ name }),
    });

    fetchFolders();
  };

  // ================= DELETE =================
  const deleteFile = async (id) => {
    await fetch(`http://localhost:5000/api/files/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    fetchFiles(localStorage.getItem("token"));
  };

  // ================= RESTORE =================
  const restoreFile = async (id) => {
    await fetch(`http://localhost:5000/api/files/restore/${id}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    // ✅ update both
    fetchTrash();
    fetchFiles(localStorage.getItem("token"));
  };

  // ================= MOVE =================
  const moveFile = async (fileId, folderId) => {
    if (!folderId) return;

    await fetch(`http://localhost:5000/api/files/move/${fileId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ folder_id: folderId }),
    });

    fetchFiles(localStorage.getItem("token"));
  };

  // ================= UPLOAD =================
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("http://localhost:5000/api/files/upload", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: formData,
    });

    const data = await res.json();

    if (res.ok) {
      setFiles((prev) => [data, ...prev]);
    }
  };

  const router = useRouter();

  const handleLogout = () => {
    // Clear all stored data
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    window.location.href = "/login";
  };

  const filteredFiles = files.filter(
    (file) => file.folder_id === currentFolder
  );

  const handleSearch = async (value) => {
  
    setSearchQuery(value);

    if (!value) {
      fetchFiles(localStorage.getItem("token"));
      return;
    }

    const res = await fetch(
      `http://localhost:5000/api/files/search?query=${value}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      }
    );

    const data = await res.json();
    setFiles(data);
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-gray-900 via-indigo-900 to-purple-900 text-white">

      {/* Sidebar */}
      <div className="w-64 bg-black/40 backdrop-blur-lg p-6 hidden md:flex flex-col border-r border-gray-700">
        <h1 className="text-2xl font-bold mb-10 text-blue-400">
          ☁️ Cloud Storage
        </h1>

        <ul className="space-y-4">
          <li
            onClick={() => {
              setShowTrash(false);
              setCurrentFolder(null);
            }}
            className="cursor-pointer px-3 py-2 rounded-lg hover:bg-white/10"
          >
            📁 My Drive
          </li>

          <li
            onClick={() => {
              setShowTrash(true);
              fetchTrash();
            }}
            className="cursor-pointer px-3 py-2 rounded-lg hover:bg-white/10"
          >
            🗑 Trash
          </li>
        </ul>
      </div>

      {/* Main */}
      <div className="flex-1">

        {/* Navbar */}
        <div className="flex justify-between px-8 py-4 border-b border-gray-700 bg-black/30">
          <h2 className="text-xl font-semibold">Dashboard</h2>
          <button onClick={handleLogout}>Logout</button>
        </div>

        <div className="p-8">

          <div className="mb-6">
            <input
              type="text"
              placeholder="🔍 Search files..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full md:w-1/3 px-4 py-2 rounded-lg border border-gray-300 text-black focus:outline-none"
            />
          </div>

          {!showTrash && (
            <>
              <div className="flex gap-4 mb-8">
                <button onClick={createFolder} className="bg-blue-600 px-4 py-2 rounded">
                  + Folder
                </button>

                <input type="file" hidden id="fileUpload" onChange={handleFileUpload} />

                <button
                  onClick={() => document.getElementById("fileUpload").click()}
                  className="bg-green-600 px-4 py-2 rounded"
                >
                  Upload
                </button>
              </div>

              {/* Folders */}
              {!currentFolder && (
                <div className="grid grid-cols-3 gap-4 mb-6">
                  {folders.map((folder) => (
                    <div
                      key={folder.id}
                      onClick={() => setCurrentFolder(folder.id)}
                      className="bg-yellow-200 text-black p-4 rounded cursor-pointer"
                    >
                      📁 {folder.name}
                    </div>
                  ))}
                </div>
              )}

              {/* Files */}
              <div className="grid grid-cols-3 gap-4">
                {(currentFolder ? filteredFiles : files).map((file) => (
                  <div key={file.id} className="bg-white text-black p-4 rounded shadow">

                    <h3 className="font-semibold">
                      {getFileIcon(file.name)} {file.name}
                    </h3>

                    <p className="text-sm text-gray-500">
                      {(file.size_bytes / 1024).toFixed(2)} KB
                    </p>

                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => downloadFile(file.id)}
                        className="bg-indigo-600 text-white px-2 py-1 rounded"
                      >
                        Download
                      </button>

                      <button
                        onClick={() => deleteFile(file.id)}
                        className="bg-red-500 text-white px-2 py-1 rounded"
                      >
                        Delete
                      </button>
                    </div>

                    <select
                      onChange={(e) => moveFile(file.id, e.target.value)}
                      className="mt-2 w-full border p-1"
                    >
                      <option value="">Move to...</option>
                      {folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>

                  </div>
                ))}
              </div>
            </>
          )}

          {/* TRASH */}
          {showTrash && (
            <div>
              <h3 className="mb-4">🗑 Trash</h3>

              {trashFiles.length === 0 ? (
                <p>No deleted files</p>
              ) : (
                <div className="grid grid-cols-3 gap-4">
                  {trashFiles.map((file) => (
                    <div key={file.id} className="bg-white text-black p-4 rounded">
                      {getFileIcon(file.name)} {file.name}

                      <button
                        onClick={() => restoreFile(file.id)}
                        className="bg-green-500 text-white px-2 py-1 mt-2"
                      >
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}