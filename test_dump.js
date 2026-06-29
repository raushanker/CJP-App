const { execSync } = require('child_process');
execSync('adb shell uiautomator dump /data/local/tmp/window_dump.xml');
const xml = execSync('adb shell cat /data/local/tmp/window_dump.xml', { encoding: 'utf-8' });
console.log(xml);
