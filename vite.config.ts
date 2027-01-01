import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
 plugins:[react()],base:'./',
 build:{sourcemap:false,rollupOptions:{output:{manualChunks(id){
  if(id.includes('node_modules')){
   if(/node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id))return 'react';
   if(/node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|decimal.js-light|react-redux|redux|@reduxjs|reselect|immer|use-sync-external-store)[\\/]/.test(id))return 'charts';
   if(id.includes('/zod/'))return 'validation';
  }
 }}}}
});
