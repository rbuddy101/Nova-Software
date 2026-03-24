'use strict';

const bytenode = require('bytenode');
const v8 = require('v8');
const fs = require('fs');

v8.setFlagsFromString('--no-lazy');

// bytenode.compileFile('./functions/functions.js', './functions/functions.jsc');
bytenode.compileFile('./main.js', './main.jsc');
bytenode.compileFile('./analytics.js', './analytics.jsc');
bytenode.compileFile('./auth-socket.js', './auth-socket.jsc');
bytenode.compileFile('./get-chrome.js', './get-chrome.jsc');
bytenode.compileFile('./new-task-manager.js', './new-task-manager.jsc');
bytenode.compileFile('./readItem.js', './readItem.jsc');
bytenode.compileFile('./updater.js', './updater.jsc');
bytenode.compileFile('./webhooks.js', './webhooks.jsc');
bytenode.compileFile('./globals.js', './globals.jsc');

//amazon
bytenode.compileFile('./amazon/scrapeRequest.js', './amazon/scrapeRequest.jsc');
// bytenode.compileFile('./amazon/site-login.js', './amazon/site-login.jsc');
bytenode.compileFile('./amazon/taskFunctions.js', './amazon/taskFunctions.jsc');
bytenode.compileFile('./amazon/login.js', './amazon/login.jsc');

//bestbuy
bytenode.compileFile('./bestbuy/taskFunctions.js', './bestbuy/taskFunctions.jsc');
bytenode.compileFile('./bestbuy/requests.js', './bestbuy/requests.jsc');
// bytenode.compileFile('./bestbuy/site-login.js', './bestbuy/site-login.jsc');

//renderer
// bytenode.compileFile('./renderer/app.js', './renderer/app.jsc');
bytenode.compileFile('./renderer/menus/menu.js', './renderer/menus/menu.jsc');
bytenode.compileFile('./renderer/menus/profiles.js', './renderer/menus/profiles.jsc');
bytenode.compileFile('./renderer/menus/proxy.js', './renderer/menus/proxy.jsc');
bytenode.compileFile('./renderer/menus/settings.js', './renderer/menus/settings.jsc');
bytenode.compileFile('./renderer/menus/analytics.js', './renderer/menus/analytics.jsc');

//walmart
bytenode.compileFile('./walmart/requests.js', './walmart/requests.jsc');
bytenode.compileFile('./walmart/encrypter.js', './walmart/encrypter.jsc');
bytenode.compileFile('./walmart/taskFunctions.js', './walmart/taskFunctions.jsc');

//freebie
bytenode.compileFile('./freebie/requests.js', './freebie/requests.jsc');

//tls client
bytenode.compileFile('./tls/client.js', './tls/client.jsc');
bytenode.compileFile('./tls/headers.js', './tls/headers.jsc');
bytenode.compileFile('./tls/ipcMiddleware.js', './tls/ipcMiddleware.jsc');
bytenode.compileFile('./tls/jar.js', './tls/jar.jsc');
bytenode.compileFile('./tls/middleware.js', './tls/middleware.jsc');

//fs.unlinkSync('./functions/functions.js')
fs.unlinkSync('./main.js')
fs.unlinkSync('./analytics.js');
fs.unlinkSync('./auth-socket.js');
fs.unlinkSync('./get-chrome.js');
fs.unlinkSync('./new-task-manager.js');
fs.unlinkSync('./readItem.js');
fs.unlinkSync('./updater.js');
fs.unlinkSync('./webhooks.js');
fs.unlinkSync('./globals.js');

//amazon
fs.unlinkSync('./amazon/scrapeRequest.js');
// fs.unlinkSync('./amazon/site-login.js');
fs.unlinkSync('./amazon/taskFunctions.js');
fs.unlinkSync('./amazon/login.js');

//bestbuy
fs.unlinkSync('./bestbuy/taskFunctions.js');
fs.unlinkSync('./bestbuy/requests.js');
// fs.unlinkSync('./bestbuy/site-login.js');

//renderer
// fs.unlinkSync('./renderer/app.js');
fs.unlinkSync('./renderer/menus/menu.js');
fs.unlinkSync('./renderer/menus/profiles.js');
fs.unlinkSync('./renderer/menus/proxy.js');
fs.unlinkSync('./renderer/menus/settings.js');
fs.unlinkSync('./renderer/menus/analytics.js');

//walmart
fs.unlinkSync('./walmart/taskFunctions.js');
fs.unlinkSync('./walmart/requests.js');
fs.unlinkSync('./walmart/encrypter.js');

//freebie
fs.unlinkSync('./freebie/requests.js');

//tls client
fs.unlinkSync('./tls/client.js');
fs.unlinkSync('./tls/headers.js');
fs.unlinkSync('./tls/ipcMiddleware.js');
fs.unlinkSync('./tls/jar.js');
fs.unlinkSync('./tls/middleware.js');