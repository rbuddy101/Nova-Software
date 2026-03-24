const { chromium } = require('playwright');

const {
    Webhook,
    MessageBuilder
} = require('discord-webhook-node');
const fs = require('fs');
const {
    timer
} = require('../functions/functions');
const hook = new Webhook(process.env.OFFERUP_HOOK || "");
const hookRolex = new Webhook(process.env.OFFERUP_ROLEX_HOOK || "");
const hookAp = new Webhook(process.env.OFFERUP_AP_HOOK || "");
const hookPatek = new Webhook(process.env.OFFERUP_PATEK_HOOK || "");


var sentHooks = [];
// read sentHooks from file
var zipCodes = ['36104', '99801', '85004', '72201', '95814', '80203', '06103', '19901', '32301', '30334', '96813', '83702', '62704', '46204', '50319', '66603', '40601', '70802', '04330', '21401', '02108', '48933', '55155', '39205', '65101', '59601', '68508', '89701', '03301', '08608', '87501', '12207', '27601', '58501', '43215', '73102', '97301', '17101', '02903', '29201', '57501', '37219', '78701', '84111', '05602', '23219', '98504', '25301', '53703', '82001', '37013', '20004', '98039', '19003', '08542', '87544', '48084', '60301', '48864', '30005', '63144', '20852', '46032', '30363', '27513', '35758', '02420', '11930', '75052', '30044', '77479', '67230', '64113', '85268', '90210', '92625', '94920', '95070', '92662', '94305', '94970', '92657', '56301', '92661', '90272', '94957', '93108', '94024', '90265', '94022', '94028', '94304', '94027', '90402', '94301', '13217', '55802', '34988', '13501', '33903', '29526', '02563', '29928', '34101', '93953', '89102', '86011', '77002', '78205', '78712', '75050', '87507', '55409', '70119', '70801', '60629', '79936', '90011', '11385', '90650', '77494', '91331', '90201', '10467', '11226', '92335', '08701', '90250', '11373', '75034', '86313', '85701', '92234', '97201', '06606', '06105', '02914', '02575', '02536', '02667', '02135', '01923', '03290', '03872', '04071', '04344', '04605', '04978']

try {
    var sentHooks = JSON.parse(fs.readFileSync('sentHooks.json', 'utf8'));
} catch (error) {
    console.log(error)
}

async function scrapePage() {
    try {
    // create browser with fullscreen mode
        const browser = await chromium.launch({
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        headless: false,
        args: ['--start-minimized'], // Start Chrome minimized
    });
    const context = await browser.newContext({
        storageState: 'state.json',
        viewport: {
            width: 1800,
            height: 1000,
        }
    })
    const page = await context.newPage()
    // wait for page to finish loading
    // read cookies from file
    //var cookies = JSON.parse(fs.readFileSync('cookies.json', 'utf8'));
    // use cookies on page playwright
    //await context.addCookies(cookies);
    await page.goto('https://offerup.com/search?PRICE_MIN=3000&DELIVERY_FLAGS=p&DISTANCE=50&q=scotty+cameron&SORT=-posted', {
        waitUntil: 'networkidle'
    });
    // click at the top of the page
    await page.click('body', {
        position: {
            x: 5,
            y: 5
        }
    });
    // await timer(120000)
    // await context.storageState({ path: 'state.json' });
    // for loop through zip codes
    console.log(zipCodes.length, 'Total Zip codes to search')
    for (let i = 0; i < zipCodes.length; i++) {

        await changeZip(page, zipCodes[i], i)
        // get all html on page and split by <a title=
        let html = await page.content()
        let splitHtml = html.split('<a title')
        // console.log(splitHtml.length)
        // loop through split html
        for (let i = 0; i < splitHtml.length; i++) {
            // log the title
            var rawText = splitHtml[i].split('alt=')[0]
            // console.log(rawText)
            // if contains word "Scotty Cameron"
            if ((rawText.toLowerCase().indexOf('scotty cameron') !== -1) && (rawText.toLowerCase().indexOf('current listings') == -1) && (rawText.toLowerCase().indexOf('(opens in a new window)') == -1) && // not greater than 2000 characters long
                (rawText.length < 2000)) {
                //console.log('Scotty Cameron found')
                // console.log(rawText)
                var title = rawText.split('aria-label="')[1].split('$')[0]
                var price = rawText.split('$')[1].split(' ')[0]
                var location = rawText.split('  in ')[1].split('"')[0]
                var link = `https://offerup.com/` + rawText.split('href="')[1].split('"')[0]
                var img = rawText.split('src="')[1].split('"')[0]
                // create object
                var foundItem = {
                    title: title,
                    price: price,
                    link: link,
                    img: img,
                    location: location,
                    zip: zipCodes[i]
                }
                console.log(foundItem)
                let embed = new MessageBuilder()
                    .setTitle(`Posted In: ${foundItem.location}`)
                    .setAuthor(foundItem.price)
                    .setURL(foundItem.link)
                    .setDescription(foundItem.title)
                    .setColor('#00b0f4')
                    .setImage(foundItem.img)
                    .setTimestamp();
                try {


                    if (!sentHooks.includes(foundItem.link)) {
                        console.log('Sending hook for: ' + foundItem.link)
                        hook.send(embed);
                        sentHooks.push(foundItem.link)
                    }
                } catch (error) {
                    console.log(error)
                }


                // Save senthooks to json file
                fs.writeFile("./sentHooks.json", JSON.stringify(sentHooks), function (err) {
                    if (err) {
                        console.log(err);
                    }
                });
            }
        }
        await timer(20000)
    }
    // close browser
    try {
        for (const page of await context.pages()) {
            await page.close();
        }
    } catch (error) {
                
    }
        try {
        await context.close();
        } catch (error) {
            
        }
        try {
            await browser.close();
            } catch (error) {
                
            }
        } catch (error) {
            console.log(error)
            try {
                for (const page of await context.pages()) {
                    await page.close();
                }
            } catch (error) {
                        
            }
                try {
                await context.close();
                } catch (error) {
                    
                }
                try {
                    await browser.close();
                    } catch (error) {
                        
                    }
        }
}
async function scrapePatekPage() {
    try {
    // create browser with fullscreen mode
        const browser = await chromium.launch({
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        headless: false,
        args: ['--start-minimized'], // Start Chrome minimized
    });
    const context = await browser.newContext({
        storageState: 'state.json',
        viewport: {
            width: 1800,
            height: 1000,
        }
    })
    const page = await context.newPage()
    // wait for page to finish loading
    // read cookies from file
    //var cookies = JSON.parse(fs.readFileSync('cookies.json', 'utf8'));
    // use cookies on page playwright
    //await context.addCookies(cookies);
    await page.goto('https://offerup.com/search?PRICE_MIN=7500&DELIVERY_FLAGS=p&DISTANCE=50&q=patek&SORT=-posted', {
        waitUntil: 'networkidle'
    });
    // click at the top of the page
    await page.click('body', {
        position: {
            x: 5,
            y: 5
        }
    });
    // await timer(120000)
    // await context.storageState({ path: 'state.json' });
    // for loop through zip codes
    console.log(zipCodes.length, 'Total Zip codes to search')

    for (let t = 0; t < 3; t++) {
        if (t == 1) {
          await  changeZip(page, '85701', 0)
        } else if (t == 2) {
            await changeZip(page, '86001', 1)
        }
        // await changeZip(page, '85268', 0)
        // get all html on page and split by <a title=
        let html = await page.content()
        let splitHtml = html.split('<a title')
        // console.log(splitHtml.length)
        // loop through split html

        for (let i = 0; i < splitHtml.length; i++) {
            try {
                // log the title
                let rawText = splitHtml[i].split('alt=')[0]
                // console.log(rawText)
                // if contains word "Scotty Cameron"
                if ((rawText.toLowerCase().indexOf('patek') !== -1) && (rawText.toLowerCase().indexOf('current listings') == -1) && (rawText.toLowerCase().indexOf('(opens in a new window)') == -1) && // not greater than 2000 characters long
                    (rawText.length < 2000)) {
                    //console.log('Scotty Cameron found')
                    // console.log(rawText)
                    let title = rawText.split('aria-label="')[1].split('$')[0]
                    let price = rawText.split('$')[1].split(' ')[0]
                    let location = rawText.split('  in ')[1].split('"')[0]
                    let link = `https://offerup.com/` + rawText.split('href="')[1].split('"')[0]
                    let img = ''
                    try {
                        img = rawText.split('src="')[1].split('"')[0]
                    } catch (error) {
                        console.log(error)
                    }
                    // create object
                    let foundItem = {
                        title: title,
                        price: price,
                        link: link,
                        img: img,
                        location: location,
                        zip: zipCodes[i]
                    }
                    console.log(foundItem)
                    let embed = new MessageBuilder()
                        .setTitle(`Posted In: ${foundItem.location}`)
                        .setAuthor(foundItem.price)
                        .setURL(foundItem.link)
                        .setDescription(foundItem.title)
                        .setColor('#00b0f4')
                        .setImage(foundItem.img)
                        .setTimestamp();
                    try {


                        if (!sentHooks.includes(foundItem.link)) {
                            console.log('Sending hook for: ' + foundItem.link)
                            hookPatek.send(embed);
                            sentHooks.push(foundItem.link)
                        }
                    } catch (error) {
                        console.log(error)
                    }


                    // Save senthooks to json file
                    fs.writeFile("./sentHooks.json", JSON.stringify(sentHooks), function (err) {
                        if (err) {
                            console.log(err);
                        }
                    });
                }
            } catch (error) {
                console.log(error)
            }
        }
    }

    // close browser
    try {
        for (const page of await context.pages()) {
            await page.close();
        }
    } catch (error) {
                
    }
        try {
        await context.close();
        } catch (error) {
            
        }
        try {
            await browser.close();
            } catch (error) {
                
            }
        } catch (error) {
            try {
                for (const page of await context.pages()) {
                    await page.close();
                }
            } catch (error) {
                        
            }
                try {
                await context.close();
                } catch (error) {
                    
                }
                try {
                    await browser.close();
                    } catch (error) {
                        
                    }
            console.log(error)
        }
}
async function scrapeApPage() {
    try {
    // create browser with fullscreen mode
        const browser = await chromium.launch({
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        headless: false,
        args: ['--start-minimized'], // Start Chrome minimized
    });
    const context = await browser.newContext({
        storageState: 'state.json',
        viewport: {
            width: 1800,
            height: 1000,
        }
    })
    const page = await context.newPage()
    // wait for page to finish loading
    // read cookies from file
    //var cookies = JSON.parse(fs.readFileSync('cookies.json', 'utf8'));
    // use cookies on page playwright
    //await context.addCookies(cookies);
    await page.goto('https://offerup.com/search?PRICE_MIN=7500&DELIVERY_FLAGS=p&DISTANCE=50&q=audemar+piguet&SORT=-posted', {
        waitUntil: 'networkidle'
    });
    // click at the top of the page
    await page.click('body', {
        position: {
            x: 5,
            y: 5
        }
    });
    // await timer(120000)
    // await context.storageState({ path: 'state.json' });
    // for loop through zip codes
    console.log(zipCodes.length, 'Total Zip codes to search')
    for (let t = 0; t < 3; t++) {
        if (t == 1) {
          await  changeZip(page, '85701', 0)
        } else if (t == 2) {
            await changeZip(page, '86001', 1)
        }

        // await changeZip(page, '85268', 0)
        // get all html on page and split by <a title=
        let html = await page.content()
        let splitHtml = html.split('<a title')
        // console.log(splitHtml.length)
        // loop through split html
        for (let i = 0; i < splitHtml.length; i++) {
            try {
                // log the title
                let rawText = splitHtml[i].split('alt=')[0]
                // console.log(rawText)
                // if contains word "Scotty Cameron"
                if ((rawText.toLowerCase().indexOf('audemar') !== -1) && (rawText.toLowerCase().indexOf('current listings') == -1) && (rawText.toLowerCase().indexOf('(opens in a new window)') == -1) && // not greater than 2000 characters long
                    (rawText.length < 2000)) {
                    //console.log('Scotty Cameron found')
                    // console.log(rawText)
                    let title = rawText.split('aria-label="')[1].split('$')[0]
                    let price = rawText.split('$')[1].split(' ')[0]
                    let location = rawText.split('  in ')[1].split('"')[0]
                    let link = `https://offerup.com/` + rawText.split('href="')[1].split('"')[0]
                    let img = ''
                    try {
                        img = rawText.split('src="')[1].split('"')[0]
                    } catch (error) {
                        console.log(error)
                    }
                    // create object
                    let foundItem = {
                        title: title,
                        price: price,
                        link: link,
                        img: img,
                        location: location,
                        zip: zipCodes[i]
                    }
                    console.log(foundItem)
                    let embed = new MessageBuilder()
                        .setTitle(`Posted In: ${foundItem.location}`)
                        .setAuthor(foundItem.price)
                        .setURL(foundItem.link)
                        .setDescription(foundItem.title)
                        .setColor('#00b0f4')
                        .setImage(foundItem.img)
                        .setTimestamp();
                    try {


                        if (!sentHooks.includes(foundItem.link)) {
                            console.log('Sending hook for: ' + foundItem.link)
                            hookAp.send(embed);
                            sentHooks.push(foundItem.link)
                        }
                    } catch (error) {
                        console.log(error)
                    }


                    // Save senthooks to json file
                    fs.writeFile("./sentHooks.json", JSON.stringify(sentHooks), function (err) {
                        if (err) {
                            console.log(err);
                        }
                    });
                }
            } catch (error) {
                console.log(error)
            }
        }
    }
    // close browser
    try {
        for (const page of await context.pages()) {
            await page.close();
        }
    } catch (error) {
                
    }
        try {
        await context.close();
        } catch (error) {
            
        }
        try {
            await browser.close();
            } catch (error) {
                
            }
        } catch (error) {
            try {
                for (const page of await context.pages()) {
                    await page.close();
                }
            } catch (error) {
                        
            }
                try {
                await context.close();
                } catch (error) {
                    
                }
                try {
                    await browser.close();
                    } catch (error) {
                        
                    }
            console.log(error)
        }
}
async function scrapeRolexPage() {
    try {
    // create browser with fullscreen mode
        const browser = await chromium.launch({
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        headless: false,
        args: ['--start-minimized'], // Start Chrome minimized
    });
    const context = await browser.newContext({
        storageState: 'state.json',
        viewport: {
            width: 1800,
            height: 1000,
        }
    })
    const page = await context.newPage()
    // wait for page to finish loading
    // read cookies from file
    //var cookies = JSON.parse(fs.readFileSync('cookies.json', 'utf8'));
    // use cookies on page playwright
    //await context.addCookies(cookies);
    await page.goto('https://offerup.com/search?PRICE_MIN=7500&DELIVERY_FLAGS=p&DISTANCE=50&q=rolex&SORT=-posted', {
        waitUntil: 'networkidle'
    });
    // click at the top of the page
    await page.click('body', {
        position: {
            x: 5,
            y: 5
        }
    });
  //  await timer(30000)
   // await context.storageState({ path: 'state.json' });
    // for loop through zip codes
    console.log(zipCodes.length, 'Total Zip codes to search')

    for (let t = 0; t < 3; t++) {
        if (t == 1) {
          await  changeZip(page, '85701', 0)
        } else if (t == 2) {
            await changeZip(page, '86001', 1)
        }
        // await changeZip(page, '85268', 0)
        // get all html on page and split by <a title=
        let html = await page.content()
        let splitHtml = html.split('<a title')
        // console.log(splitHtml.length)
        // loop through split html
        for (let i = 0; i < splitHtml.length; i++) {
            try {
                // log the title
                let rawText = splitHtml[i].split('alt=')[0]
                // console.log(rawText)
                // if contains word "Scotty Cameron"
                if ((rawText.toLowerCase().indexOf('rolex') !== -1) && (rawText.toLowerCase().indexOf('current listings') == -1) && (rawText.toLowerCase().indexOf('(opens in a new window)') == -1) && // not greater than 2000 characters long
                    (rawText.length < 2000)) {
                    //console.log('Scotty Cameron found')
                    // console.log(rawText)
                    let title = rawText.split('aria-label="')[1].split('$')[0]
                    let price = rawText.split('$')[1].split(' ')[0]
                    let location = rawText.split('  in ')[1].split('"')[0]
                    let link = `https://offerup.com/` + rawText.split('href="')[1].split('"')[0]
                    let img = ''
                    try {
                        img = rawText.split('src="')[1].split('"')[0]
                    } catch (error) {
                        console.log(error)
                    }
                    // create object
                    let foundItem = {
                        title: title,
                        price: price,
                        link: link,
                        img: img,
                        location: location,
                        zip: zipCodes[i]
                    }
                    console.log(foundItem)
                    let embed = new MessageBuilder()
                        .setTitle(`Posted In: ${foundItem.location}`)
                        .setAuthor(foundItem.price)
                        .setURL(foundItem.link)
                        .setDescription(foundItem.title)
                        .setColor('#00b0f4')
                        .setImage(foundItem.img)
                        .setTimestamp();
                    try {


                        if (!sentHooks.includes(foundItem.link)) {
                            console.log('Sending hook for: ' + foundItem.link)
                            hookRolex.send(embed);
                            sentHooks.push(foundItem.link)
                        }
                    } catch (error) {
                        console.log(error)
                    }


                    // Save senthooks to json file
                    fs.writeFile("./sentHooks.json", JSON.stringify(sentHooks), function (err) {
                        if (err) {
                            console.log(err);
                        }
                    });
                }
            } catch (error) {
                console.log(error)
            }
        }
    }
    // close browser
    try {
        for (const page of await context.pages()) {
            await page.close();
        }
    } catch (error) {
                
    }
        try {
        await context.close();
        } catch (error) {
            
        }
        try {
            await browser.close();
            } catch (error) {
                
            }
        } catch (error) {
            try {
                for (const page of await context.pages()) {
                    await page.close();
                }
            } catch (error) {
                        
            }
                try {
                await context.close();
                } catch (error) {
                    
                }
                try {
                    await browser.close();
                    } catch (error) {
                        
                    }
            console.log(error)
        }
}

async function changeZip(page, zipCode, i) {
    if (i == 0) {
        await page.keyboard.press('Tab')
        await timer(1000)
        await page.keyboard.press('Tab')
        await timer(1000)
        await page.keyboard.press('Tab')
        await timer(1000)
        await page.keyboard.press('Tab')
        await timer(1000)
        await page.keyboard.press('Tab')
        await timer(1000)
        await page.keyboard.press('Tab')
        await timer(1000)
        await page.keyboard.press('Tab')
        await timer(1000)
        await page.keyboard.press('Enter');
        await timer(3000)
    }
    // click body > div.MuiDialog-root > div.MuiDialog-container.MuiDialog-scrollPaper > div > div.jss532.jss534 > div > div > div:nth-child(3) > div:nth-child(2) > button > div
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter');
    // clear input body > div.MuiDialog-root > div.MuiDialog-container.MuiDialog-scrollPaper > div > form > div.jss532.jss534.jss592 > div > div > div.MuiGrid-root.MuiGrid-container.MuiGrid-spacing-xs-1.MuiGrid-item.MuiGrid-direction-xs-column.MuiGrid-align-items-xs-center.MuiGrid-justify-content-xs-center > div:nth-child(1) > div > div > input
    // hit tab 4 times
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    // hit backspace
    await page.keyboard.press('Backspace')

    await page.keyboard.type(zipCode)
    // hit enter key and wait for new page to load
    await page.keyboard.press('Enter');
    await timer(5000)
}

var DELAY = 180000;



async function scrapeLoop() {
    while (true) {
        try {
        await scrapeRolexPage();
        }catch (e) {}
        try {
        await scrapeApPage();
    }catch (e) {}
    try {
        await scrapePatekPage();
    }catch (e) {}
    try {
        await scrapePage();
    }catch (e) {}
        await timer(DELAY);
    }
}

scrapeLoop();




module.exports = {
    scrapePage
}
