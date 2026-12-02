import {defineConfig} from '@playwright/test';import 'dotenv/config';
export default defineConfig({testDir:'./tests/e2e',timeout:90000,workers:1,retries:0,use:{baseURL:process.env.ATLAS_TEST_URL||'http://127.0.0.1:3000',locale:'en-US',viewport:{width:1440,height:950},trace:'retain-on-failure'},reporter:[['list'],['json',{outputFile:'reports/e2e/playwright-results.json'}]]})
