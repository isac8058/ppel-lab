"""Local static server with HTTP byte ranges for seeking in the supplied films."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import io,os,sys,re
os.chdir(Path(__file__).resolve().parents[1])

class LocalServer(ThreadingHTTPServer):
    def server_bind(self):
        # Local numeric address only. No reverse hostname lookup is needed.
        from socketserver import TCPServer
        TCPServer.server_bind(self)
        self.server_name,self.server_port=self.server_address

class Handler(SimpleHTTPRequestHandler):
    def send_head(self):
        path=Path(self.translate_path(self.path))
        match=re.fullmatch(r'bytes=(\d+)-(\d*)',self.headers.get('Range',''))
        if not (match and path.suffix=='.mp4' and path.is_file()):return super().send_head()
        size=path.stat().st_size
        start=int(match[1]);end=min(size-1,int(match[2] or size-1))
        if start>end:
            self.send_error(416);return None
        self.send_response(206)
        self.send_header('Content-Type','video/mp4')
        self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
        self.send_header('Accept-Ranges','bytes')
        self.send_header('Content-Length',str(end-start+1))
        self.end_headers()
        with path.open('rb') as stream:
            stream.seek(start)
            return io.BytesIO(stream.read(end-start+1))
    def copyfile(self,source,outputfile):
        try:super().copyfile(source,outputfile)
        except (ConnectionResetError,ConnectionAbortedError,BrokenPipeError):pass

if __name__=='__main__':
    with LocalServer(('127.0.0.2',int(sys.argv[1]) if sys.argv[1:] else 8765),Handler) as server:
        server.serve_forever()
