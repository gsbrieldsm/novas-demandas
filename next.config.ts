import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: ['localhost:3000']
    }
  },
  images: {
    unoptimized: true
  },
  async redirects() {
    // A versão animada virou o site principal; o link de teste leva para a raiz.
    return [{ source: '/site-v2.html', destination: '/', permanent: false }]
  },
  async rewrites() {
    return [
      // Site institucional (estático) na raiz
      { source: '/', destination: '/site.html' },
      // Landing exclusiva de captação audiovisual
      { source: '/captacao', destination: '/captacao.html' },
      // Política de privacidade (exigida pela Meta para o app GM & Co Tráfego)
      { source: '/privacidade', destination: '/privacidade.html' },
      // Manual de marca GM mkt (apresentação navegável)
      { source: '/apresentacao', destination: '/apresentacao.html' },
      { source: '/apresentacao-tec', destination: '/apresentacao-tec.html' },
      // Relatório de entrega Ever4u (migração Uoou → Nuvemshop)
      { source: '/migracao-ever4u', destination: '/migracao-ever4u.html' },
      { source: '/etiquetas-ever4u', destination: '/etiquetas-ever4u.html' },
    ]
  },
}

export default nextConfig
