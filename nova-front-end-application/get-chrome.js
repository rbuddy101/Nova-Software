const bytenode = require('bytenode');
const v8 = require('v8');
const getChrome = require('get-chrome');
const fs = require('fs')
const os = require('os');
const main = require('./main');
const {
    dialog
  } = require('electron');

console.log(getChrome());
const timer = function(ms){return new Promise(function(res){setTimeout(res, ms);})}

let platform = process.platform;
console.log('OS: ' +  platform)

switch (platform) {
    case 'linux':

        fs.access(`${getChrome('linux')}`, function (error) {
            if (error) {
                console.log("Directory does not exist.")
                async function warnit() {
                    console.log("Please Install Chrome")
                    main.removeLoading();
                    await timer(4000)
                    let dialog_options = {
                        title: 'Missing Chrome',
                        message: 'Please download Google Chrome',
                        detail: 'Please download Google Chrome to its default path on your computer',
                        buttons: [
                          "I will download Chrome in order to use Nova"
                        ]
                      };
                      dialog.showMessageBox(dialog_options);
                }
                return warnit();
            } else {
                console.log("Directory exists.");
                
                async function removeit() {
                    await timer(4000)
                    await main.removeLoading();
                }
                return removeit()
                
            }
        });  
        exports.path = getChrome('linux');
        break;

    case 'win32':
        fs.access(`${'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'}`, function (error) {
            if (error) {
        fs.access(`${'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'}`, function (error) {
            if (error) {
                console.log("Directory does not exist.")
                async function warnit() {
                    main.removeLoading();
                    await timer(4000)
                    console.log("Please Install Chrome")
                    let dialog_options = {
                        title: 'Missing Chrome',
                        message: 'Please download Google Chrome',
                        detail: 'Please download Google Chrome to its default path on your computer ->  C:/Program Files/Google/Chrome/Application/chrome.exe',
                        buttons: [
                          "I will download Chrome in order to use Nova"
                        ]
                      };
                      dialog.showMessageBox(dialog_options);
                }
                return warnit();
            } else {
                console.log("Chrome directory exists Using 64 Bit Chrome, if you're reading this just know you're 2x better than 32 bit Chrome plebs.");
                main.removeLoading();
                exports.path = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
            }
        });    
        }else {
            console.log("Chrome directory exists Using 32 Bit Chrome, if you're reading this you're a pleb.");
            main.removeLoading();
            exports.path = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';
        }})
        break;

    case 'darwin':
        fs.access(`${'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}`, function (error) {
            if (error) {
                console.log("Directory does not exist.")
                async function warnit() {
                    main.removeLoading();
                    await timer(4000)
                    console.log("Please Install Chrome")
                    let dialog_options = {
                        title: 'Missing Chrome',
                        message: 'Please download Google Chrome',
                        detail: 'Please download Google Chrome to its default path on your mac, it should be in the /Applications/ folder',
                        buttons: [
                          "I will download Chrome in order to use Nova"
                        ]
                      };
                      dialog.showMessageBox(dialog_options);
                }
                return warnit();
            } else {
                console.log("Directory exists.");
                async function removeit() {
                    await timer(4000)
                    await main.removeLoading();
                }
                return removeit()
                
            }
        });  
        exports.path = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
        break;
}