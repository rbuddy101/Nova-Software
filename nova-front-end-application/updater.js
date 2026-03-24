const bytenode = require('bytenode');
const v8 = require('v8');
// require electron builder
const { autoUpdater } = require("electron-updater");
const ProgressBar = require('electron-progressbar');
const main = require('./main');
const { dialog } = require('electron')
let progressBar;

autoUpdater.logger = require("electron-log");
autoUpdater.logger.transports.file.level = "debug";
autoUpdater.autoDownload = false;
//disable auto updating

module.exports = function (callback) {
  try {
    autoUpdater.checkForUpdates();
    autoUpdater.on('update-available', function() {
      dialog.showMessageBox({
          type: "info",
          title: "Update avaialble",
          message: 'A new version of Nova is available. Do you want to update now? Will download in background.',
          buttons: ["update", "no"]
    }).then( function (result)  {
          let buttonIndex = result.response
          if(buttonIndex === 0) {
              autoUpdater.downloadUpdate();
              progressBar = new ProgressBar({
                indeterminate: false,
                text: 'Downloading update...',
                detail: 'Wait...'
              });
              progressBar
                .on('completed', function() {
                  try {
                console.info(`download completed...`);
                progressBar.detail = 'Donload Finished. Running...';
              } catch (error) {
                console.log(error)
            }
                })
                .on('aborted', function(value) {
                console.info(`download aborted... ${value}`);
                });
          }
      }).catch( function (err) { console.log(err)})
    });
    autoUpdater.on('update-downloaded', function () {
      try {
        autoUpdater.quitAndInstall(false, true)
      } catch (error) {
        console.log(error)
    }
    });
    autoUpdater.on('download-progress', function (progressObj) {
      try{
        progressBar.value = progressObj.percent;
        let log_message = "Download speed: " + progressObj.bytesPerSecond;
        log_message = log_message + ' - Downloaded ' + progressObj.percent + '%';
        log_message = log_message + ' (' + progressObj.transferred + "/" + progressObj.total + ')';
        progressBar.detail = log_message;
      }catch(err){
        console.log(err)
      }
    });
  } catch (error) {
    console.log(error)
}
};
