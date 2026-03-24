// See: https://medium.com/@TwitterArchiveEraser/notarize-electron-apps-7a5f988406db
const bytenode = require('bytenode');
const v8 = require('v8');
const appleInfo = require('../private/private.js')
const fs = require('fs');
const path = require('path');
var electron_notarize = require('electron-notarize');

module.exports = async function (params) {
    // Only notarize the app on Mac OS only.
    if (process.platform !== 'darwin') {
        return;
    }
    console.log('afterSign hook triggered', params);

    // Same appId in electron-builder.
    let appId = 'com.novasoftwarellc.novaAutom8'

    let appPath = path.join(params.appOutDir, `${params.packager.appInfo.productFilename}.app`);
    if (!fs.existsSync(appPath)) {
        console.log(`Cannot find application at, if you're building on Mac this is an issue: ${appPath}`);
    } else {
        console.log(`Notarizing ${appId} found at ${appPath}`);

        try {
            await electron_notarize.notarize({
                appBundleId: appId,
                appPath: appPath,
                appleId: appleInfo.user,
                appleIdPassword: appleInfo.pass,
            });
        } catch (error) {
            console.error(error);
        }
    
        console.log(`Done notarizing ${appId}`);
    }


};