var fs = require('fs')
const {
    createClient,
    convertProxy,
} = require('../functions/functions')
var proxyPool = []
var activeClients = []
var activeClientsIndex = 0

// read text file to array

var fs = require('fs')
var data = fs.readFileSync('./proxies.txt', 'utf8')
var lines = data.split('\r\n')
lines.forEach(function (line) {
    proxyPool.push(convertProxy(line))
})
console.log(proxyPool)


function newProxy() {
    var proxy = proxyPool[Math.floor(Math.random() * proxyPool.length)]
    return proxy
}

async function inititalizeClients() {
    for (var i = 0; i < 100; i++) {
        activeClients.push(await createClient())
    }
}

function returnRandomClient() {
    if (activeClientsIndex <= (activeClients.length - 2)) {
        activeClientsIndex++
    } else {
        activeClientsIndex = 0
    }
    return (activeClients[activeClientsIndex])
}

inititalizeClients()

module.exports = {
    returnRandomClient,
    newProxy
}

process.on('SIGINT', function () {
    process.exit(0);
})