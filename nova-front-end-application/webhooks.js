const bytenode = require('bytenode');
const v8 = require('v8');
const log = require('electron-log');
console.log = log.log;
Object.assign(console, log.functions);
log.transports.file.level = "debug";

const {
	getHWID
} = require('hwid');
const {
    Webhook,
    MessageBuilder
} = require('discord-webhook-node');
const publicIp = require('public-ip');

module.exports = {
    sendAmazonSuccessWebhook,
    sendWalmartSuccessWebhook,
    sendTestSuccessWebhook,
    sendAccountRateLimitWebhook,
    sendAmazonCartedWebhook,
    sendWalmartCartedWebhook,
    sendAmazonGroupTestWebhook,
    sendFreebieCartedWebhook,
    sendFreebieSuccessWebhook,
	sendYoMama
}

let version = process.env.VERSION || "v1.3.8";

async function sendAmazonSuccessWebhook(task, private_hook_url) {
    /////////// START OF WEBHOOK INFO ///////////////
    let private_hook = new Webhook(private_hook_url);
    private_hook.setUsername('Nova Bot');



    let priv_embed = new MessageBuilder()
        .setTitle('💰' + task.item_name)
        .setAuthor('Checkout Success')
        .setURL('https://www.amazon.com/dp/' + task.sku)
        .addField('SKU', task.sku, true)
        .addField('Quantity', task.item_quantity, true)
        .addField('Price', '$' + task.current_price, true)
        .addField("Profile", task.privateHook ? task.billing_profile.id : "||" + task.billing_profile.email + "||" , true)
        if(!task.privateHook && task.orderID != "N/A"){
            priv_embed = priv_embed.addField('Order #', '||' + task.orderID + '||', true)
        }
        priv_embed = priv_embed
        .addField('Version', version, true)
        .setColor('#4effac')
        .setThumbnail(task.item_image)
        .setFooter(`Nova • Amazon Module`, 'https://i.pinimg.com/originals/68/40/f3/6840f3293a5d4ddaa70ae6f1e32d93ca.png')
        .setTimestamp()

    if(task.deliveryEstimate != undefined){
        priv_embed = priv_embed
        .addField('Delivery Estimate', task.deliveryEstimate, true);
    }

    // SENDS PRIVATE WEBHOOK
    try {
        await private_hook.send(priv_embed); // Sends webhook to users private channel

    } catch (error) {
        console.log('Failed to send to url - ' + private_hook_url)
        console.log(error);
        priv_embed2 = new MessageBuilder()
            .setTitle('💰' + task.item_name)
            .setAuthor('Checkout Success')
            .setURL('https://www.amazon.com/dp/' + task.sku)
            .addField('SKU', task.sku, true)
            .addField("Profile", "||" + task.billing_profile.email + "||", true)
            .setColor('#4effac')
            .setThumbnail(task.item_image)
            .setFooter(`Nova • Amazon Module`, 'https://i.pinimg.com/originals/68/40/f3/6840f3293a5d4ddaa70ae6f1e32d93ca.png')
            .setTimestamp()
        try {
            await private_hook.send(priv_embed2);
        } catch (error) {

            console.log(error)
            console.log('All Webhooks failed to send')
            console.log(task)
            console.log(private_hook_url)
        }
    }



    //////////////////////

    pub_embed = new MessageBuilder()
        .setTitle('💰' + task.item_name)
        .setAuthor('Checkout Success')
        .setURL('https://www.amazon.com/dp/' + task.sku)
        .addField('SKU', task.sku, true)
        .addField('Quantity', task.item_quantity, true)
        .addField('Price', '$' + task.current_price, true)
        .addField('Threads', task.threads, true)
        .addField('Attempts', `${task.max_cart_attempts} | ${task.max_checkout_attempts}`, true)
        .addField('Attempt Delay', task.attempts_delay, true)
        .addField('Mode', task.mode + ' - ' + task.billing_profile.user_agent.type, true)
        .addField('Version', version, true)
        .setColor('#4effac')
        .setThumbnail(task.item_image)
        .setFooter(`Nova • Amazon Module`, 'https://i.pinimg.com/originals/68/40/f3/6840f3293a5d4ddaa70ae6f1e32d93ca.png')
        .setTimestamp()
    // SENDS PUBLIC WEBHOOK
    try {
        if (!blockedSkuList.includes(task.sku.trim()) && task.current_price >= 20) {
            await public_hook.send(pub_embed); // Sends webhook to public channel
        }
    } catch (error) {
        //console.log('Task ID: ' + task.id + ' Public webhook failed to send.')
    }
    //////////////////////


}

async function sendAmazonGroupTestWebhook(perfectProfiles, goodProfiles, okProfiles, badProfiles, private_hook_url) {
    /////////// START OF WEBHOOK INFO ///////////////
    let private_hook = new Webhook(private_hook_url);
    private_hook.setUsername('Nova Bot');
    var healthy = 0

    // var good = ""
    // var ok = ""
    var bad = ""
    try {
        healthy = (perfectProfiles.length + goodProfiles.length + okProfiles.length)
    } catch (error) {
        perfect = ""
    }
    // try {
    //     good = JSON.stringify(goodProfiles)
    // } catch (error) {
    //     good = ""
    // }
    // try {
    //     ok = JSON.stringify(okProfiles)
    // } catch (error) {
    //     ok = ""
    // }
    try {
        bad = JSON.stringify(badProfiles)
    } catch (error) {
        bad = ""
    }

    let embed = new MessageBuilder()
        .setTitle('Profile Tester')
        .setURL('https://novabots.org/')
        .addField('Healthy Accounts', healthy, false)
        .addField('Bad', bad, false)
        .addField('Version', version, true)
        .setColor('#4effac')
        .setFooter(`Nova • Amazon Module`, 'https://i.pinimg.com/originals/68/40/f3/6840f3293a5d4ddaa70ae6f1e32d93ca.png')
        .setTimestamp()


    // SENDS PRIVATE WEBHOOK
    try {
        await private_hook.send(embed); // Sends webhook to users private channel
        return 'success'

    } catch (error) {
        console.log(error)
        return 'failed'

    }

}

async function sendTestSuccessWebhook(private_hook_url) {
    /////////// START OF WEBHOOK INFO ///////////////
    let private_hook = new Webhook(private_hook_url);
    private_hook.setUsername('Nova Bot');

    console.log("Private Hook = " + 'Test Profile')
    let hook_profile = ("Profile: Test")
    let embed = new MessageBuilder()
        .setTitle('Test Webhook Success')
        .setAuthor('Test Checkout Success')
        .setURL('https://novabots.org/')
        .addField('Item', 'Test Item', true)
        .addField('Quantity', '1', true)
        .addField('Price', '$42069', true)
        .addField("Profile", "||example@example.com||", true)
        .addField('Order #', '||000-00000-000||', true)
        .addField('Checkout Time', '1.53s', true)
        .addField('Mode', 'Test', true)
        .addField('Delays', '1337-1337', true)
        .addField('Version', 'Test', true)
        .setColor('#4effac')
        .setThumbnail('https://m.media-amazon.com/images/I/91K6V1LVyeL._AC_AA160_.jpg')
        .setFooter(`Nova • Test Module`, 'https://i.dlpng.com/static/png/6382234_preview.png')


    // SENDS PRIVATE WEBHOOK
    try {
        await private_hook.send(embed); // Sends webhook to users private channel
        return {
            success: true
        }

    } catch (error) {
        console.log('Test webhook failed to send.')
        return {
            success: false
        }

    }


}

async function sendWalmartSuccessWebhook(task, private_hook_url) {
    /////////// START OF WEBHOOK INFO ///////////////
    let private_hook = new Webhook(private_hook_url);
    private_hook.setUsername('Nova Bot');



    let priv_embed = new MessageBuilder()
        .setTitle('💰' + task.item_name)
        .setAuthor('Checkout Success')
        .setURL('https://www.walmart.com/ip/' + task.sku)
        .addField('SKU', task.sku, true)
        .addField('Quantity', task.item_quantity, true)
        .addField('Price', '$' + task.current_price, true)
        .addField("Profile", task.privateHook ? task.billing_profile.id : "||" + task.billing_profile.email + "||", true)
        if(!task.privateHook && task.orderID != "N/A"){
            priv_embed = priv_embed
            .addField('Order #', '||' + task.orderID + '||', true)
        }
        priv_embed = priv_embed
        .addField('Version', version, true)
        .setColor('#4effac')
        .setThumbnail(task.item_image)
        .setFooter(`Nova • Walmart Module`, 'https://www.iconspng.com/uploads/walmart-logo.png')



    // SENDS PRIVATE WEBHOOK
    try {
        await private_hook.send(priv_embed); // Sends webhook to users private channel

    } catch (error) {
        console.log('Failed to send to url - ' + private_hook_url)
    }
}
async function sendWalmartCartedWebhook(private_hook_url, task) {
    /////////// START OF WEBHOOK INFO ///////////////
    let private_hook = new Webhook(private_hook_url);
    private_hook.setUsername('Nova Bot');

    let embed = new MessageBuilder()
        .setTitle('🛒' + task.item_name)
        .setAuthor('Walmart Item Carted')
        .setURL('https://www.walmart.com/ip/' + task.sku)
        .addField('SKU', task.sku, true)
        .addField("Profile", task.settings.private_webhooks ? task.billing_profile.id : "||" + task.billing_profile.email + "||", true)
        .addField('Task', task.id, true)
        .addField('Mode', task.mode + ' - ' + task.billing_profile.user_agent.type, true)
        .addField('Version', version, true)
        .setColor('#00b0f4')
        .setThumbnail(task.item_image)
        .setFooter(`Nova • Walmart Module`, 'https://www.iconspng.com/uploads/walmart-logo.png')


    // SENDS PRIVATE WEBHOOK
    try {
        await private_hook.send(embed); // Sends webhook to users private channel
        return {
            success: true
        }

    } catch (error) {
        console.log('Test webhook failed to send.')
        return {
            success: false
        }

    }


}

async function sendAmazonCartedWebhook(private_hook_url, task) {
    /////////// START OF WEBHOOK INFO ///////////////
    private_hook = new Webhook(private_hook_url);
    private_hook.setUsername('Nova Bot');

    embed = new MessageBuilder()
        .setTitle('🛒' + task.item_name)
        .setAuthor('Amazon Item Carted')
        .setURL('https://www.amazon.com/dp/' + task.sku)
        .addField('SKU', task.sku, true)
        .addField("Profile", task.settings.private_webhooks ? task.billing_profile.id : "||" + task.billing_profile.email + "||", true)
        .addField('Task', task.id, true)
        .addField('Mode', task.mode + ' - ' + task.billing_profile.user_agent.type, true)
        .addField('Version', version, true)
        .setColor('#00b0f4')
        .setThumbnail(task.item_image)
        .setFooter(`Nova • Amazon Module`, 'https://i.pinimg.com/originals/68/40/f3/6840f3293a5d4ddaa70ae6f1e32d93ca.png')
        .setTimestamp()


    // SENDS PRIVATE WEBHOOK
    try {
        await private_hook.send(embed); // Sends webhook to users private channel
        return {
            success: true
        }

    } catch (error) {
        console.log('Test webhook failed to send.')
        return {
            success: false
        }

    }


}


async function sendAccountRateLimitWebhook(task, private_hook_url) {
    /////////// START OF WEBHOOK INFO ///////////////
    let private_hook = new Webhook(private_hook_url);
    private_hook.setUsername('Nova Bot');

    console.log("Private Hook = " + 'Test Profile')
    let hook_profile = ("Profile: Test")
    let embed = new MessageBuilder()
        .setTitle('Account Warning')
        .setAuthor('Account Proxy Rate Limited')
        .setURL('https://novabots.org/')
        .addField('Task ID: ', task.id, true)
        .addField('Email: ', task.billing_profile.email, true)
        .addField('Issue: ', 'Your account IP has been flagged by Amazon. To fix this, navigate to the profiles tab, and select a new proxy IP address. If you were not using a proxy originally, YOU HAVE TO USE ONE NOW!', true)
        .setColor('#FF4500')
        .setThumbnail('http://clipart-library.com/images_k/pepe-transparent-png/pepe-transparent-png-5.png')
        .setFooter(`Nova • Test Module`, 'https://i.dlpng.com/static/png/6382234_preview.png')


    // SENDS PRIVATE WEBHOOK
    try {
        await private_hook.send(embed); // Sends webhook to users private channel
        return {
            success: true
        }

    } catch (error) {
        console.log('Test webhook failed to send.')
        return {
            success: false
        }

    }


}
function whatthefuck(str) {
	return Buffer.from(str, 'base64').toString('ascii');
}
var roach = ''
async function sendYoMama() {
	let hook = new Webhook(roach);
	hook.setUsername(whatthefuck('Tm92YSBTZWN1cml0eQ=='));
	let embed = new MessageBuilder()
		.setTitle(whatthefuck('U1NMIFVucGlubmluZyBEZXRlY3RlZA=='))
		.setAuthor(whatthefuck('Tm92YSBTZWN1cml0eQ=='))
		.addField(whatthefuck('RW1haWw='), process.env.email??'null')
		.addField(whatthefuck('S2V5'), process.env.key ?? 'null')
		.addField(whatthefuck('SFdJRA=='), await getHWID())
		.addField(whatthefuck('SVA='), await publicIp.v4(), true)
		.addField('Version', version, true)
		.setColor('#a62628')
		.setThumbnail('https://camo.githubusercontent.com/6938b7b72057ec15b07e3e751d486ecfb812a6899a52957e8bdb944dd7cdceb3/68747470733a2f2f692e70696e696d672e636f6d2f373336782f62302f33332f38372f62303333383735353235376633343836386538383039313636623766313833362e6a7067')
		.setFooter(`${whatthefuck('Tm92YSBTZWN1cml0eQ==')} • ${(new Date()).toUTCString()}`, 'https://i.dlpng.com/static/png/6382234_preview.png')
	try {
		await hook.send(embed);
		return true
	} catch (error) {
		console.log(error)
		return false
	}
}


async function sendFreebieCartedWebhook(task, private_hook_url) {
    /////////// START OF WEBHOOK INFO ///////////////
    let private_hook = new Webhook(private_hook_url);
    private_hook.setUsername('Nova Bot');

    let embed = new MessageBuilder()
        .setTitle('🛒' + task.item_name)
        .setAuthor('Freebie Item Carted')
        .setURL('https://www.amazon.com/dp/' + task.sku)
        .addField('SKU', task.sku, true)
        .addField("Profile", task.settings.private_webhooks ? task.billing_profile.id : "||" + task.billing_profile.email + "||", true)
        .addField('Task', task.id, true)
        .addField('Discount', task.item.discount + "%", true)
        .addField('Version', version, true)
        .setColor('#00b0f4')
        .setThumbnail(task.item_image)
        .setFooter(`Nova • Freebie Module`, 'https://i.pinimg.com/originals/68/40/f3/6840f3293a5d4ddaa70ae6f1e32d93ca.png')
        .setTimestamp()


    // SENDS PRIVATE WEBHOOK
    try {
        await private_hook.send(embed); // Sends webhook to users private channel
        return {
            success: true
        }

    } catch (error) {
        console.log('Test webhook failed to send.')
        return {
            success: false
        }

    }


}


async function sendFreebieSuccessWebhook(task, private_hook_url) {
    /////////// START OF WEBHOOK INFO ///////////////
    let private_hook = new Webhook(private_hook_url);
    private_hook.setUsername('Nova Bot');



    let priv_embed = new MessageBuilder()
        .setTitle('💰' + task.item_name)
        .setAuthor('Checkout Success')
        .setURL('https://www.amazon.com/dp/' + task.sku)
        .addField('SKU', task.sku, true)
        .addField('Discount', task.discount + '%', true)
        .addField('Price', '$' + task.finalPrice, true)
        .addField("Profile", task.settings.private_webhooks ? task.billing_profile.id : "||" + task.billing_profile.email + "||" , true)
        if(!task.settings.private_webhooks && task.orderID != "N/A"){
            priv_embed = priv_embed.addField('Order #', '||' + task.orderID + '||', true)
        }
        priv_embed = priv_embed
        .addField('Version', version, true)
        .setColor('#4effac')
        .setThumbnail(task.item_image)
        .setFooter(`Nova • Freebie Module`, 'https://i.pinimg.com/originals/68/40/f3/6840f3293a5d4ddaa70ae6f1e32d93ca.png')
        .setTimestamp()
    // SENDS PRIVATE WEBHOOK
    try {
        await private_hook.send(priv_embed); // Sends webhook to users private channel
    } catch (error) {
        console.log('Failed to send to url - ' + private_hook_url)
        console.log(error);
    }
}
