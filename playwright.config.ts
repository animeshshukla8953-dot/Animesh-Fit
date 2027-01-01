import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./tests/e2e',timeout:45000,workers:1,
 use:{baseURL:'http://127.0.0.1:4289',headless:true,viewport:{width:1440,height:1000},launchOptions:process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{args:['--no-sandbox']}},
 webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4289 --strictPort',url:'http://127.0.0.1:4289',reuseExistingServer:true,timeout:30000}
});
