const io = require('socket.io-client');
var WebSocketClient = require('websocket').client;

const socketToken = process.env.SOCKET_BEARER_TOKEN || "";
var request = require('request');
var mongoose = require("mongoose");
const DB_URI = process.env.DB_URI || "mongodb://localhost:27017/monitor";
const BROADCASTER_URL = process.env.CLOUD_ACCOUNT_BROADCASTER_URL || "https://example.com/cloud-account-broadcaster";
const APP_SOCKET_URL = process.env.APP_SOCKET_URL || "ws://127.0.0.1:3000";
const MONITOR_SOCKET_URL = process.env.MONITOR_SOCKET_URL || "ws://127.0.0.1:4000/ws";

const timer = function (ms) {
    return new Promise(function (res) {
        setTimeout(res, ms);
    })
};

function getFormattedTime(date) {
    var d = date || new Date();
    var z = n => ('0' + n).slice(-2);
    var zz = n => ('00' + n).slice(-3);
    return `${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}.${zz(d.getMilliseconds())}`;
}

mongoose.connect(DB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
});
const connection = mongoose.connection;
connection.once("open", async () => {
    console.log("MongoDB database connected, STARTING");
    // await start();
});
connection.on("error", (error) => console.log("Error: " + error));
connection.on("disconnected", () => console.log("Lost connectiong to MongoDB"));
connection.on("reconnected", () => console.log("Reconnected to MongoDB"));
connection.on("connected", () => console.log("Connected to MongoDB"));

var CloudSchema = new mongoose.Schema({
    webhook: String,
    acc_email: String,
    acc_pass: String,
    nova_email: String,
    sid: String,
    cookieString: String,
    addressID: String,
    items: Array,
    needsUpdate: String,
    subscriptionID: String,
    running: Boolean,
    active: Boolean,
    logs: Array,
    prime: Boolean,
	turboCsrf: String,
	buyboxCsrf: String,
}, {
    bufferCommands: false
})

const Cloudaccounts = mongoose.model('Cloudaccs', CloudSchema, 'cloudaccs');

var ItemsSchema = new mongoose.Schema({
    sku: String,
    name: String,
    price: String,
    img: String,
    offerid: String,
    priority: String
}, {
    bufferCommands: false
})

const Items = mongoose.model('Items', ItemsSchema, 'items');

async function logacc(subscriptionID, log) {
    try {
        let date = Date.now();
        let dateMessage = new Date().toLocaleString('US');
        let accdata = await Cloudaccounts.findOne({
            subscriptionID: subscriptionID
        });
        //push to mongo logs array with max 20
        await Cloudaccounts.updateOne({
            subscriptionID: subscriptionID
        }, {
            $push: {
                logs: {
                    $each: [{
                        msg: log.msg,
                        type: log.type,
                        time: dateMessage,
                        millis: date
                    }],
                    $slice: 20,
                    $sort: {
                        millis: -1
                    }
                }
            }
        })
        //send to broadcaster
        var options = {
            'method': 'POST',
            'url': BROADCASTER_URL,
            'headers': {
                'Authorization': 'Bearer ' + socketToken,
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            form: {
                'nova_email': accdata.nova_email,
                'subscriptionID': subscriptionID,
                'event': `{"msg":"${log.msg}", "type":"${log.type}"}`,
                'type': 'cloud-event'
            }
        };
        request(options, function (error, response) {
            if (error) throw new Error(error);
        });
    } catch (error) {
        console.log(error)
    };
}

async function updateUserSelections(info, initial) {
	messageAllWorkers({
		type: 'add-account',
		initial: initial,
		account: info.subscriptionID,
	})
}
async function stopAccount(subscriptionID) {
	messageAllWorkers({
		type: 'remove-profile',
		initial: false,
		account: subscriptionID
	})
}

socket = io(APP_SOCKET_URL, {
    reconnectionDelayMax: 3000,
    upgrade: false,
    transports: ['websocket'],
}, );
socket.on('network-update', function (netUpdate) {
    networkStatus = netUpdate
})

var skus = {}

async function monitorConnect() {
    var client = new WebSocketClient();
    try {
        client.on('connectFailed', async function (error) {
            try {
				console.log('connect failed')
                await timer(1000)
                client.connect(MONITOR_SOCKET_URL);
            } catch (error) {
                console.log(error)
            }
        });

        client.on('connect', function (connection) {
            try {
                console.log('Connected to Go Monitors');

                connection.on('error', function (error) {
					console.log(error)
                });
                connection.on('close', function () {
                    try {
						console.log('closed')
                        client.connect(MONITOR_SOCKET_URL);
                    } catch (error) {
                        console.log(error)
                    }
                });
                connection.on('message', async function (message) {
                    try {
                        message = JSON.parse(message.utf8Data)
                    } catch (error) {
                        message = message.utf8Data
                    }
                    
                    if (message.Type == "hive-restock") {
                        var data = message
                        try {
							if (typeof skus[data.sku] === 'undefined' || ((parseInt(Date.now()) - parseInt(skus[data.sku].time)) > 10000)){
								messageAllWorkers({
									type: 'ping',
									sku: data.sku,
									offerid: data.offerid
								})
								skus[data.sku] = {
									time: Date.now(),
								}
								console.log('Go Monitors Pinged Restock For ' + data.sku + " @ " + getFormattedTime())
							}
                        } catch (err) {
                            console.log(err)
                        }
                    }
                });
            } catch (error) {
                //console.log(error)
            }
        });

        client.connect(MONITOR_SOCKET_URL);
    } catch (error) {
        console.log(error)
    }
}
monitorConnect()

socket.on('restock', async function (data) {
    try {
		if (typeof skus[data.sku] === 'undefined' || ((parseInt(Date.now()) - parseInt(skus[data.sku].time)) > 10000)) {
			messageAllWorkers({
				type: 'ping',
				sku: data.sku,
				offerid: data.offerid
			})
			skus[data.sku] = {
				time: Date.now(),
			}
			console.log('Other Monitor Pinged Restock For ' + data.sku + " @ " + getFormattedTime())
		}
    } catch (err) {
        console.log(err)
    }
});

const IPC = require('ipc-node-go')
const ipc = new IPC('./nova-cloud')
ipc.init()

ipc.on('log', (data) => {
	console.log(data)
})
//Log all error from stderr
ipc.on('error', console.error)

ipc.on('hook', (data) => {
	socket.emit('hook', JSON.parse(data), 'Full Cloud 2.1')
})
//
ipc.send('message', {
	type: 'Test'
})
// send and receive and an acknowledgement

setInterval(() => {
	ipc.sendAndReceive('yoo', 'Hello, how are you doing?', (err, data) => {})
}, 15000)
// Sends a message to all workers
function messageAllWorkers(object) {
	ipc.send('message', object)
}

accounts = {}

var messenger = require('messenger');
monitor_server = messenger.createListener(12000);
monitor_server.on('error', function (message, data) {
    console.log(message)
    console.log(data)
})
monitor_server.on('restock', async function (message, data) {
    try {
		if (typeof skus[data.sku] === 'undefined' || ((parseInt(Date.now()) - parseInt(skus[data.sku].time)) > 10000)) {
			messageAllWorkers({
				type: 'ping',
				sku: data.sku,
				offerid: data.offerid
			})
			skus[data.sku] = {
				time: Date.now(),
			}
			console.log('Other Monitor Pinged Restock For ' + data.sku + " @ " + getFormattedTime())
		}
    } catch (err) {
        console.log(err)
    }
});
monitor_server.on('remove-account', function (message, subscriptionID) {
	if (subscriptionID !== "" && typeof subscriptionID !== 'undefined') {
        stopAccount(subscriptionID);
    } else {
        logacc(subscriptionID, {
            msg: `Tried to remove an account that is not running.`,
            type: 'error'
        })
    }
})
monitor_server.on('stop-account', function (message, subscriptionID) {
	if (subscriptionID !== "" && typeof subscriptionID !== 'undefined'){
        stopAccount(subscriptionID);
    } else {
        logacc(subscriptionID, {
            msg: `Tried to stop an account that is not running.`,
            type: 'error'
        })
    }
})
monitor_server.on('update-account', async function (message, subscriptionID) {
    let data = await Cloudaccounts.findOne({
        subscriptionID: subscriptionID
    });
    if (typeof data.acc_pass !== 'undefined' && data.acc_pass.length > 0 && typeof data.acc_email !== 'undefined' && data.items.length > 0) {
        updateUserSelections(data, false)
    } else {
        logacc(subscriptionID, {
            msg: `Invalid account data while trying to update account.`,
            type: 'error'
        })
    }
})
monitor_server.on('new-item', async function (message, sku) {
    console.log(`adding new item (${sku}):`);
    newitemdata = await Items.findOne({
        sku: sku
    });
    let newitem = {
        "sku": newitemdata.sku,
        "offerID": newitemdata.offerid,
        "item_image": newitemdata.img,
        "item_name": newitemdata.name,
        "accounts": []
    };
    if (typeof skus[sku] !== 'undefined') {
        skus[sku].sku = newitemdata.sku;
        skus[sku].offerID = newitemdata.offerid;
        skus[sku].item_image = newitemdata.img;
        skus[sku].item_name = newitemdata.name;
    } else {
        skus[sku] = newitem;
    }
    messageAllWorkers({
        type: 'add-sku',
        item: newitem
    })
})
process.on('uncaughtException', function (err) {
    console.error(err);
	 console.error(err.stack);
    console.log("Node NOT Exiting...");
});
