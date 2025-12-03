import { useState } from "react";

const API_BASE = "http://localhost:3000"; // ← nanti diganti URL Railway

function App() {
  const [status, setStatus] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploading(true);
    setStatus(`Mengupload & mengkonversi ${files.length} file...`);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      setStatus(`Memproses (${i + 1}/${files.length}): ${file.name}`);

      const formData = new FormData();
      formData.append("file", file);

      try {
        const res = await fetch(`${API_BASE}/convert`, {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          console.error("Gagal convert:", await res.text());
          continue;
        }

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = url;
        a.download = file.name.replace(/\.[^/.]+$/, "") + ".mp4";
        a.click();

        URL.revokeObjectURL(url);
      } catch (err) {
        console.error("Error:", err);
      }
    }

    setStatus("Selesai memproses semua file.");
    setIsUploading(false);
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>WEBM → MP4 Converter</h1>
        <p style={styles.desc}>
          Pilih satu atau beberapa file, server akan mengkonversinya menjadi .mp4
        </p>

        <label style={styles.button}>
          {isUploading ? "Memproses..." : "UPLOAD FILE WEBM"}
          <input
            type="file"
            accept="video/webm"
            multiple
            onChange={handleUpload}
            disabled={isUploading}
            style={{ display: "none" }}
          />
        </label>

        {status && <p style={{ marginTop: 20 }}>{status}</p>}
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    background: "#f0f2f5",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontFamily: "sans-serif",
  },
  card: {
    padding: 32,
    background: "#fff",
    borderRadius: 16,
    textAlign: "center",
    width: "100%",
    maxWidth: 480,
    boxShadow: "0 10px 20px rgba(0,0,0,0.1)",
  },
  title: {
    fontSize: 24,
    marginBottom: 8,
    fontWeight: 700,
  },
  desc: {
    color: "#666",
    fontSize: 14,
    marginBottom: 20,
  },
  button: {
    display: "inline-block",
    background: "#0070f3",
    color: "#fff",
    padding: "14px 24px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: "bold",
    boxShadow: "0 4px 10px rgba(0,112,243,0.3)",
  },
};

export default App;
