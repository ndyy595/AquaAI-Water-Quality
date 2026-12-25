"""
SERVER.PY - Máy Chủ HTTP Cục Bộ Tối Ưu Cho AquaAI
Khởi chạy web server nhẹ, tự động mở trình duyệt và thiết lập MIME types chuẩn xác.
"""

import http.server
import socketserver
import webbrowser
import os
import sys

PORT = 8080
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class CustomHTTPHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def end_headers(self):
        # Tránh cache trong quá trình phát triển
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()

    def guess_type(self, path):
        # Đảm bảo Content-Type chuẩn cho JavaScript ES và CSS
        if path.endswith('.js'):
            return 'application/javascript; charset=utf-8'
        if path.endswith('.css'):
            return 'text/css; charset=utf-8'
        if path.endswith('.json'):
            return 'application/json; charset=utf-8'
        if path.endswith('.csv'):
            return 'text/csv; charset=utf-8'
        return super().guess_type(path)

def run():
    os.chdir(DIRECTORY)
    server_address = ('', PORT)
    
    try:
        with socketserver.TCPServer(server_address, CustomHTTPHandler) as httpd:
            url = f"http://localhost:{PORT}"
            print("=" * 65)
            print(f"🚀 AquaAI Web Server đang chạy tại: {url}")
            print(f"📁 Thư mục phục vụ: {DIRECTORY}")
            print("💡 Đang tự động mở trình duyệt web mặc định...")
            print("🛑 Nhấn Ctrl+C để dừng máy chủ bất cứ lúc nào.")
            print("=" * 65)
            
            # Tự động mở trình duyệt
            webbrowser.open(url)
            
            httpd.serve_forever()
    except OSError as e:
        if e.errno == 98 or e.errno == 10048:
            alt_port = PORT + 1
            print(f"⚠️ Cổng {PORT} đang bận, thử cổng {alt_port}...")
            with socketserver.TCPServer(('', alt_port), CustomHTTPHandler) as httpd:
                url = f"http://localhost:{alt_port}"
                print(f"🚀 AquaAI Web Server đang chạy tại: {url}")
                webbrowser.open(url)
                httpd.serve_forever()
        else:
            print(f"❌ Lỗi khởi động server: {e}")
            sys.exit(1)
    except KeyboardInterrupt:
        print("\n👋 Máy chủ đã dừng. Cảm ơn bạn đã sử dụng AquaAI!")
        sys.exit(0)

if __name__ == '__main__':
    run()
