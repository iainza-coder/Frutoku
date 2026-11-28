const http = require("http");
const fs = require("fs");
const path = require("path");

const port = 3000;

const server = http.createServer((request, response) => {
  const file = request.url === "/" ? "/index.html" : request.url;
  const filePath = path.join(__dirname, file);
  fs.readFile(filePath, (err, data) => {
    if (err) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    const ext = path.extname(filePath);
    const type = ext === ".html" ? "text/html" : ext === ".js" ? "text/javascript" : "text/plain";
    response.writeHead(200, { "Content-Type": type });
    response.end(data);
  });
});

server.listen(port, () => {
  console.log("Server running at http://localhost:" + port);
});
