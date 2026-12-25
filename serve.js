// Local preview: node serve.js, then open http://localhost:8080
// YouTube does not play inside pages opened directly from disk (file://).
const http = require("http");
const fs = require("fs");
const path = require("path");

const FILES = {
  "/": ["index.html", "text/html"],
  "/style.css": ["style.css", "text/css"],
  "/script.js": ["script.js", "text/javascript"],
};

http.createServer((req, res) => {
  const file = FILES[req.url.split("?")[0]];
  if (!file) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": `${file[1]}; charset=utf-8` });
  res.end(fs.readFileSync(path.join(__dirname, file[0])));
}).listen(8080, "localhost", () => console.log("Open http://localhost:8080"));
