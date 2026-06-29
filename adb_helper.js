const { execSync } = require('child_process');

function dump() {
  execSync('adb shell uiautomator dump /data/local/tmp/window_dump.xml');
  return execSync('adb shell cat /data/local/tmp/window_dump.xml', { encoding: 'utf-8' });
}

function find(xml, query) {
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(?:text|content-desc)="[^"]*${escapedQuery}[^"]*".*?bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`, 'i');
  const match = xml.match(regex);
  if (match) {
    return {
      x: Math.floor((parseInt(match[1]) + parseInt(match[3])) / 2),
      y: Math.floor((parseInt(match[2]) + parseInt(match[4])) / 2)
    };
  }
  return null;
}

const args = process.argv.slice(2);
const command = args[0];
const query = args[1];

if (command === 'tap') {
  const xml = dump();
  const coords = find(xml, query);
  if (coords) {
    console.log(`Tapping ${query} at ${coords.x}, ${coords.y}`);
    execSync(`adb shell input tap ${coords.x} ${coords.y}`);
  } else {
    console.log(`NOT FOUND: ${query}`);
    process.exit(1);
  }
} else if (command === 'type') {
  const xml = dump();
  const coords = find(xml, query);
  if (coords) {
    console.log(`Tapping ${query} at ${coords.x}, ${coords.y}`);
    execSync(`adb shell input tap ${coords.x} ${coords.y}`);
    const text = args.slice(2).join(' ').replace(/ /g, '%s');
    execSync(`adb shell input text "${text}"`);
  } else {
    console.log(`NOT FOUND: ${query}`);
    process.exit(1);
  }
} else if (command === 'find') {
  const xml = dump();
  const coords = find(xml, query);
  if (coords) {
    console.log(`FOUND: ${query} at ${coords.x}, ${coords.y}`);
  } else {
    console.log(`NOT FOUND: ${query}`);
    process.exit(1);
  }
}
