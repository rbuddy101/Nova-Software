const bytenode = require('bytenode');
const v8 = require('v8');
const {
    app
} = require("electron");
const io = require("socket.io-client");
const main = require('./main');
let socket;
let authFails = 0
exports.connect = async function (server, key, apiKey, bot_version) {
    try {
        serverstring = process.env.SOCKET_URL || server.replace(/(^\w+:|^)\/\//, '')
        main.front_logger('connecting to auth');
        var hwid = await main.getHWID();
        socket = io(`wss://${server}`, {
            upgrade: false,
            transports : ['websocket', 'polling', 'flashsocket'],
            reconnectionDelayMax: 10000,
            reconnectionAttempts: 60000,
            auth: {
                token: key,
                desktop: true,
                apiKey: apiKey,
                version: bot_version,
                hwid: hwid
            }
        });
        roomName = (key + ':' + apiKey)
        socket.on('connect', function () {
            main.front_logger('successfully connected to auth');
            socket.emit('room', 'instances');
            socket.emit('create', roomName)
        });
        socket.on('disconnect', async function () {
            console.log('Disconnected from auth');
            main.front_logger('Disconnected from auth');
        });
        // socket.io.on("reconnect_failed", () => {
        //     authFails++
        //     if(authFails > 5) {
        //         console.log('Disconnected from auth for too long');
        //         main.front_logger('Shutting down...');
        //         app.quit();
        //     }
            
        // });
        socket.on('connect_error', async function () {
            console.log('Auth connection error');
            main.front_logger('attempting to reconnect to auth...');
        });
        socket.on('message', function (message) {
            console.log(message)
        });
        socket.io.on("reconnect", async (attempt) => {
            let auth = await main.reconnectionAuthentication();
            if(auth.authentic === true){
                console.log('Auth session is healthy.');
                main.front_logger('Auth session is healthy...');
            } else {
                try {
                socket.emit('check-key-users', key)
                } catch (error) {
                    console.log(error)
                }
                // authFails++
                // if(authFails > 3) {
				// 	console.log('Auth information is corrupted... quitting the application.');
				// 	main.front_logger('Auth information is corrupted... quitting the application.');
				// 	app.quit();
                // }
            }
        });
        // socket.on('reconnect', function() {
        //     // Connected, let's sign-up for to receive messages for this room
        //     main.front_logger('successfully connected to auth');
        //     socket.emit('room', 'instances');
        // });
        socket.on('unbind', function () {
            console.log('unbind auth')
            async function unbind() {
                main.front_logger('got unbind request, packing up...');
                await main.executeJs(`localStorage.removeItem('authentication')`);
                main.front_logger('quitting application...')
                app.quit();
            }
            unbind();
        });

        socket.on('error', function (err) {
            main.front_logger('auth socket error: ' + err);
            //socket.destroy();
        })
    } catch (err) {
        main.front_logger(err);
    }
    return socket
}
