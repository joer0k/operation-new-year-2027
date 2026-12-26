from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os,webbrowser
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'dist'))
with ThreadingHTTPServer(('127.0.0.1',8127),SimpleHTTPRequestHandler) as server:
    print('http://127.0.0.1:8127/   Ctrl+C to stop')
    webbrowser.open('http://127.0.0.1:8127/')
    server.serve_forever()
