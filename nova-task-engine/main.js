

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



//

// send and receive and an acknowledgement
let i = 0
setInterval(() => {
	
	console.log("adding task")
	ipc.send('message', {
		type: 'add-task',
		id: i.toString(),
		site: `shopify`,
		domain: `funko.com`,
		proxies: ["http://username:password@127.0.0.1:8080"]
	})
	i++
}, 15000)
// Sends a message to all workers
function messageAllWorkers(object) {
	ipc.send('message', object)
}

process.on('uncaughtException', function (err) {
    console.error(err);
	 console.error(err.stack);
    console.log("Node NOT Exiting...");
});
