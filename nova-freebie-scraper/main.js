const {
    Console
} = require('console');
const timer = function (ms) {
	return new Promise(function (res) {
		setTimeout(res, ms);
	})
}
const {checkSaveAholic }= require('./facebook/saveAholic.js')
const {checkSaveAholicTel }= require('./telegram/saveAholic.js')
const io = require('socket.io-client');
let socket = io(process.env.SCRAPER_SOCKET_URL || "ws://127.0.0.1:3000", {
    //socket = io("ws://localhost:3000", {
    reconnectionDelayMax: 3000,
    reconnectionAttempts: 'Infinity',
    upgrade: false,
    transports: ['websocket'],
    auth: {
        token: {
            email: process.env.SCRAPER_EMAIL || "archive@example.com",
            key: process.env.SCRAPER_KEY || "redacted",
            version: "3.0.0",
            ip: "1.1.1.1"
        }
    }
}, );
socket.on('connect', function () {
    console.log('Connected to server');
});
async function allScrapers() {
    checkSaveAholicTel(socket)

    while (true) {
        //await checkSaveAholic()
        await timer(20000)
    }
}

allScrapers()
