/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'export',
  // GitHub Pages 하위 경로 배포 (https://<user>.github.io/piccube-solver/)
  //   정적 자산 · 라우트 링크 · center-orient-table.json fetch가 이 basePath를 따른다.
  basePath: '/piccube-solver',
  images: { unoptimized: true },
};

module.exports = nextConfig;
