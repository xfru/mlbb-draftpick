#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::io::{Read, Write};
use std::net::{SocketAddr, TcpStream};
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::Manager;

struct LocalServer(Mutex<Option<Child>>);

fn server_ready() -> bool {
    let Ok(mut stream) = TcpStream::connect_timeout(
        &SocketAddr::from(([127, 0, 0, 1], 3000)),
        Duration::from_millis(250),
    ) else {
        return false;
    };
    let _ = stream.set_read_timeout(Some(Duration::from_millis(500)));
    if stream
        .write_all(b"GET /api/auth/status HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n")
        .is_err()
    {
        return false;
    }
    let mut response = String::new();
    stream.read_to_string(&mut response).is_ok()
        && response.starts_with("HTTP/1.1 200")
        && response.contains("\"authenticated\"")
}

fn project_root() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .expect("src-tauri must be inside the project")
        .to_path_buf()
}

fn copy_missing(source: &std::path::Path, target: &std::path::Path) -> std::io::Result<()> {
    if source.is_dir() {
        std::fs::create_dir_all(target)?;
        for entry in std::fs::read_dir(source)? {
            let entry = entry?;
            copy_missing(&entry.path(), &target.join(entry.file_name()))?;
        }
    } else if !target.exists() {
        std::fs::copy(source, target)?;
    }
    Ok(())
}

fn start_server(app: &tauri::AppHandle) -> Result<Option<Child>, String> {
    if server_ready() {
        return Ok(None);
    }
    if TcpStream::connect_timeout(
        &SocketAddr::from(([127, 0, 0, 1], 3000)),
        Duration::from_millis(250),
    )
    .is_ok()
    {
        return Err("Port 3000 digunakan aplikasi lain. Tutup aplikasi itu lebih dulu.".into());
    }

    let root = if cfg!(debug_assertions) {
        project_root()
    } else {
        app.path()
            .resource_dir()
            .map_err(|error| error.to_string())?
            .join("app")
    };
    if !root.join("dist/index.html").exists() {
        return Err("Paket frontend tidak ditemukan.".into());
    }

    let node = if cfg!(debug_assertions) {
        PathBuf::from("node")
    } else {
        app.path()
            .resource_dir()
            .map_err(|error| error.to_string())?
            .join("node.exe")
    };
    let data_dir = if cfg!(debug_assertions) {
        root.join("data")
    } else {
        let target = app.path().app_data_dir().map_err(|error| error.to_string())?;
        std::fs::create_dir_all(&target).map_err(|error| error.to_string())?;
        copy_missing(&root.join("data/heroes.json"), &target.join("heroes.json"))
            .map_err(|error| error.to_string())?;
        copy_missing(&root.join("data/heroes"), &target.join("heroes"))
            .map_err(|error| error.to_string())?;
        target
    };

    let mut child = Command::new(node)
        .arg("server/index.js")
        .current_dir(root)
        .env("KG2_DATA_DIR", data_dir)
        .env("PORT", "3000")
        .env("HTTPS_PORT", "3443")
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|error| format!("Gagal menjalankan Node.js: {error}"))?;

    let deadline = Instant::now() + Duration::from_secs(20);
    while Instant::now() < deadline {
        if server_ready() {
            return Ok(Some(child));
        }
        if let Ok(Some(status)) = child.try_wait() {
            return Err(format!("Server berhenti saat memulai: {status}"));
        }
        std::thread::sleep(Duration::from_millis(250));
    }
    let _ = child.kill();
    let _ = child.wait();
    Err("Server lokal tidak siap dalam 20 detik.".into())
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let child = start_server(app.handle()).map_err(std::io::Error::other)?;
            app.manage(LocalServer(Mutex::new(child)));
            if let Some(window) = app.get_webview_window("main") {
                window.navigate("http://localhost:3000/admin".parse()?)?;
                window.show()?;
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("failed to build desktop application")
        .run(|app, event| {
            if let tauri::RunEvent::Exit = event {
                if let Some(server) = app.try_state::<LocalServer>() {
                    if let Ok(mut guard) = server.0.lock() {
                        if let Some(mut child) = guard.take() {
                            let _ = child.kill();
                            let _ = child.wait();
                        }
                    }
                }
            }
        });
}
