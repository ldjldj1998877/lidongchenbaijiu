import { defineConfig } from "vite";

// GitHub Pages에서는 https://<아이디>.github.io/<저장소이름>/ 주소로 열리므로 base 경로를 맞춰 줍니다.
export default defineConfig({
  base: "./",
});
