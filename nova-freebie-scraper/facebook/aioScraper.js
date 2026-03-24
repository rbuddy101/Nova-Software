const { chromium } = require('playwright');

const {
    Webhook,
    MessageBuilder
} = require('discord-webhook-node');
const fs = require('fs');
const {
    timer
} = require('../functions/functions');
const hook = new Webhook(process.env.FB_HOOK || "");
const hookUnfiltered = new Webhook(process.env.FB_UNFILTERED_HOOK || "");

const hookMarketplace = new Webhook(process.env.FB_MARKETPLACE_HOOK || "")

var sentHooks = [];
// read sentHooks from file
var fbPages = [
    'https://www.facebook.com/groups/Scottycameronbuysell1?sorting_setting=CHRONOLOGICAL_LISTINGS' // Scotty Cameron Only Buy Sell' 
    , 'https://www.facebook.com/groups/403320541888282?sorting_setting=CHRONOLOGICAL' // Scotty Cameron Buy-Sell-Trade
    , 'https://www.facebook.com/groups/247703465621796?sorting_setting=CHRONOLOGICAL_LISTINGS' // Putter Enthusiast Unlimited
    , 'https://www.facebook.com/groups/369456886743164?sorting_setting=CHRONOLOGICAL' // Scotty's Lounge: All things Scotty Cameron
    , 'https://www.facebook.com/groups/scottycameronswapshop?sorting_setting=CHRONOLOGICAL_LISTINGS' // Scotty Cameron Swap Shop
    ,'https://www.facebook.com/groups/291366664642027?sorting_setting=CHRONOLOGICAL_LISTINGS' // Scotty Cameron T,S,G
    , 'https://www.facebook.com/groups/2983115418655720?sorting_setting=CHRONOLOGICAL' // Scotty Cameron Marketplace
    , 'https://www.facebook.com/groups/2103508193245622/?sorting_setting=CHRONOLOGICAL' // SCOTTY CAMERON MAIL DAY
    , 'https://www.facebook.com/groups/2204744242?sorting_setting=CHRONOLOGICAL' // Scotty Cameron



]
var locations = [
    'london',
    'denver',
    '108300105860288',
    'dallas',
    'boston',
    'phoenix',
    'sac',
    'portland',
    '103120529728059',
    'minneapolis',
    '108065585880605',
    'tampa',
    'batonrouge',
    '109274819098185',
    '109430532409629',
    'santodomingo',
    'ottawa',
    'toronto',
    '111551465530472',
    'edmonton',
    'vancouver',
    '105551086144475',
    'edmonton',

]
try {
    var sentHooks = JSON.parse(fs.readFileSync('sentHooks.json', 'utf8'));
} catch (error) {
    console.log(error)
}

async function scrapePage(fbPage) {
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
                height: 8000,
            }
        })
        const page = await context.newPage()
        // wait for page to finish loading
        // read cookies from file
        //var cookies = JSON.parse(fs.readFileSync('cookies.json', 'utf8'));
        // use cookies on page playwright
        //await context.addCookies(cookies);
        await page.goto(fbPage, {
            waitUntil: 'networkidle',
            timeout:100000
        });
          //await timer(60000)
   await timer(10000)
    // //     //save browser context to state.json
     //  await context.storageState({ path: 'state.json' });


// see if body contains this text William, your account has been locked
         var html = await page.content()
            if (html.indexOf("William, your account has been locked") !== -1) {
                console.log("Account locked")
                hookMarketplace.send("Account Locked");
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
                return
            }

        // evaluate xpath playwrite
        // await page.evaluate(() => {
        //     document.evaluate('//*[@id="facebook"]/body/div[5]', document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue.remove()    
        // })
        // save playwrite cookies
        // await timer(300000)

        // // save cookies to file

        // var cookies = await context.cookies()
        // // save to json file
        // var json = JSON.stringify(cookies);
        // fs.writeFileSync('cookies.json', json);



        // get query selector by role
        const querySelector = await page.$('[role="feed"]');

        // get innerHTML
        const innerHTML = await querySelector.innerHTML();
        //console.log(innerHTML);
        // grab all hrefs
        // var hrefs = innerHTML.match(/amzn\.to\/[a-zA-Z0-9]+/)[0]

        // console.log(hrefs)
        var dealDivs = []
        // get string in between 2 strings
        const stringInBetween = innerHTML.split(`nested/pressable`)
        stringInBetween.forEach(async element => {
            /*if (element.toLowerCase().indexOf('see more') !== -1) {
                console.log('See more')
                let html = await page.content()
                await html.locator(':has-text("See more")').click();
            }*/
            //  console.log(element)

            // filter out img tags from element
            // if (element.toString().indexOf(`<img`) !== -1) {
            //     element = element.toString().split(`<img`)[0]
            // }
            dealDivs.push(element)


        })
        var cleanedDeals = []
        // create an array of words to check against to see if it's a Scotty Cameron Putter for sale
        var goodWords = [' gss', ' sss', 'phantom', 'newport', 'timeless', 'buttonback', 'circle t', 'tour ', 'rat ', ' ct', 'np2', ' t ', 'masterful', '009', '🐀', 'won', 'winner', 'win', 'finally', 'welded', 'super']
        var badWords = ['looking for', 'wtb', 'buying', 'want to buy', 'anybody have', 'iso', 'in search of', 'studio design', 'special select']
        dealDivs.forEach(async element => {

            // if (element.toString().indexOf(`href="https://amzn.to/`) !== -1) {
            //     var pulledLink = element.toString().split(`href="https://amzn.to/`)[1].split(`?`)[0];
            //     pulledLink = 'https://amzn.to/' + pulledLink;
            //     console.log('HREF Link found. Pushing: ' + pulledLink)
            //     let newelement = pulledLink + element.toString().replace(/<\/?[^>]+(>|$)/g, "").replace(/\s+/g, " ").trim()
            //     cleanedDeals.push(newelement)
            // } else if (element.toString().indexOf(`href="https://www.amazon.com/`) !== -1) {
            //     var pulledLink = element.toString().split(`href="https://www.amazon.com/`)[1].split(`?`)[0];
            //     pulledLink = 'https://www.amazon.com/' + pulledLink;
            //     console.log('HREF Link found. Pushing: ' + pulledLink)
            //     let newelement = pulledLink + element.toString().replace(/<\/?[^>]+(>|$)/g, "").replace(/\s+/g, " ").trim()
            //     cleanedDeals.push(newelement)

            // } else if (element.toString().indexOf(`amzn.to`) !== -1) {
            //     cleanedDeals.push(element.toString().replace(/<\/?[^>]+(>|$)/g, "").replace(/\s+/g, " ").trim())
            // }
            // if element to string and tolowercase contains goodwords and not bad words
            var title = ''
            try {
                title = element.split(`data-ad-preview="message"`)[1].split(`</span></div>`)[0]
                // console.log("Found title:" ,title)
                // remove html and div tags from title
                title = title.replace(/<\/?[^>]+(>|$)/g, "").replace(/\s+/g, " ").trim().split('">')[1]
                console.log("Found title clean:", title)
                // convert &amp; to &
                title = title.replace(/&amp;/g, '&')
                // convert &quot; to "
                title = title.replace(/&quot;/g, '"')
            } catch (error) {
                //console.log(error)
            }
            // if title contains good words and not bad words
            if (typeof title !== 'undefined') {

                console.log('Found good word in title: ' + title)
                // log word found
              //  console.log(element)
                // find image in element
                var image = ''
                try {
                    image = element.split(`www.facebook.com/photo/`)[1].split(`</div>`)[0].split(`src="`)[1].split(`">`)[0]
                    // convert &amp; to &
                    image = image.replace(/&amp;/g, '&')
                    // remove `"` from end of string
                    image = image.replace(/"$/, "")
                    console.log('Found image: ' + image)
                } catch (error) {
                    //console.log(error)
                    try {
                        // find content in https://scontent link
                        image = `https://scontent` + element.split(`src="https://scontent`)[1].split(`">`)[0]
                        // convert &amp; to &
                        image = image.replace(/&amp;/g, '&')
                        // remove `"` from end of string
                        image = image.replace(/"$/, "")
                        console.log('Found image: ' + image)

                    } catch (error) {

                    }
                }
                var author = ''
                try {
                    author = element.split(`dir="auto"><`)[1].split(`</span></div>`)[0]
                    // console.log("Found title:" ,title)
                    // remove html and div tags from title
                    author = author.replace(/<\/?[^>]+(>|$)/g, "").replace(/\s+/g, " ").trim().split('">')[1]
                    console.log("Found Author:", author)
                } catch (error) {
                    //console.log(error)
                }
                var authorLink = ''

                    // find author link in element, looks like href="/groups/291366664642027/user/100056447396012/?__cft__[0]=AZXss_Z46HXRJMIhqunPedmDdITMfDZDxXbj3bU-mVgnRLKCCczfoVYD1UhkRRcvdmKLhV3TmGx1J4dKfWgnS7vMxz0Mam9mIwLAKsCSTqtb5fzV0-ghpcR_Yj9HlCJnPIVMpIcAcYLSBYkEn4yke2ELe1BEQcFlhk5DrXo_OY-LdAXWqrUpxjn974d1YWd2GD_y9OqacEAkGmtUioYuyP15&__tn__=-UC%2CP-R
                    try {
                        authorLink = element.split(`/user/`)[1].split(`?`)[0];
                        authorLink = 'https://www.facebook.com/' + authorLink;
                        console.log('Author Link found. Pushing: ' + authorLink)
                    } catch (error) {
                        //console.log(error)
                    }
                
                // get post link
                // search for https://www.facebook.com/groups/ links
                var postLink = ''
                try {
                    postLink = element.split(`href="https://www.facebook.com/groups/`)[1].split(`?`)[0];
                    postLink = 'https://www.facebook.com/groups/' + postLink;
                    console.log('Post Link found. Pushing: ' + postLink)
                } catch (error) {
                    //console.log(error)
                }
                try {
                    var groupName = ''
                    groupName = element.split(`<title>Shared with Members of `)[1].split(`</title>`)[0];
                } catch (error) {
                    //console.log(error)
                }
                // build an object with the title, image, author, and post link
                // if title lowercase index of scot then push to cleanedDeals
                

                if (goodWords.some(word => title.toLowerCase().includes(word)) && !badWords.some(word => title.toLowerCase().includes(word))) {
                    var newDeal = {
                        title: title,
                        image: image,
                        author: author,
                        authorLink: authorLink,
                        postLink: postLink,
                        groupName: groupName,
                        filtered: true
                    }

                } else {
                    var newDeal = {
                        title: title,
                        image: image,
                        author: author,
                        authorLink: authorLink,
                        postLink: postLink,
                        groupName: groupName,
                        filtered: false
                    }
                }
                if (!sentHooks.includes(postLink)) {
                    cleanedDeals.push(newDeal)
                }
            

            }

        })



        cleanedDeals.forEach(async function (element) {
            console.log(element)
            let embed = new MessageBuilder()
                .setTitle(`Posted In: ${element.groupName}`)
                .setAuthor(element.author)
                .setURL(element.postLink)
                .setDescription(element.title + " " + element.authorLink)
                .setColor('#00b0f4')
                .setImage(element.image)
                .setTimestamp();
            try {

                console.log('Sending hook for: ' + element.postLink)
                if (!sentHooks.includes(element.postLink)) {
                    if (element.filtered == true) {
                    hook.send(embed);
                    sentHooks.push(element.postLink)
                    } else {
                        hookUnfiltered.send(embed);
                        sentHooks.push(element.postLink)
                    }
                }
            } catch (error) {
                console.log(error)
                console.log(newItems[i])
            }

        })
        // Save senthooks to json file
        fs.writeFile("./sentHooks.json", JSON.stringify(sentHooks), function (err) {
            if (err) {
                console.log(err);
            }
        });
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
        //console.log(allDeals)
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
};

async function scrapeMarketplace(location) {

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
                height: 800,
            }
        })
        const page = await context.newPage()
        // wait for page to finish loading
        // read cookies from file
        //var cookies = JSON.parse(fs.readFileSync('cookies.json', 'utf8'));
        // use cookies on page playwright
        //await context.addCookies(cookies);
        await page.goto(`https://www.facebook.com/marketplace/${location}/search?minPrice=2500&daysSinceListed=7&deliveryMethod=local_pick_up&query=Scotty%20Cameron&exact=false`, {
            waitUntil: 'networkidle',
            timeout:100000
        });
        // await timer(300000000)
        // save browser context to state.json
        // await context.storageState({ path: 'state.json' });




        // evaluate xpath playwrite
        // await page.evaluate(() => {
        //     document.evaluate('//*[@id="facebook"]/body/div[5]', document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue.remove()    
        // })
        // save playwrite cookies
        // await timer(300000)


        // get query selector by role
        const querySelector = await page.$('[role="main"]');

        // get innerHTML
        var innerHTML = await querySelector.innerHTML();
        innerHTML = innerHTML.split("outside your search")[0]
        //console.log(innerHTML);
        // grab all hrefs
        // var hrefs = innerHTML.match(/amzn\.to\/[a-zA-Z0-9]+/)[0]

        // console.log(hrefs)
        var dealDivs = []
        // get string in between 2 strings

        const stringInBetween = innerHTML.split(`href="/marketplace/item/`)
        // for loop through stringInBetween
        for (let i = 1; i < stringInBetween.length; i++) {
            try {
                // if contains index of "Results from outside your search" break loop
                if (stringInBetween[i].indexOf(`Results from outside your search`) !== -1) {
                    console.log("Found Results from outside your search")
                    break
                }
                // split by ::after
                stringInBetween[i] = stringInBetween[i].split(`::after`)[0]
                // extract link
                var link = `https://www.facebook.com/marketplace/item/` + stringInBetween[i].split(`"`)[0]
                // replace &amp; with &
                link = link
                var img = stringInBetween[i].split(`src="`)[1].split(`"`)[0]
                // replace &amp; with &
                img = img.replace(/&amp;/g, '&')
                // push link to dealDivs
                // split by >$ for price
                var price = stringInBetween[i].split(`dir="auto"`)[1].split(`</span>`)[0]

                var title = stringInBetween[i].split(`webkit-box">`)[1].split(`</span>`)[0]

                var location = stringInBetween[i].split(`dir="auto"`)[3].split(`">`)[1].split(`</span>`)[0]
                var itemId = link.split("/item/")[1].split("/")[0]
                console.log("Found location: " + location)
                console.log("Found title: " + title)
                console.log("Found price", price)
                console.log('Found image: ' + img)
                console.log("Found link: " + link)
                //  console.log(stringInBetween[i])
                if (title.toLowerCase().indexOf('scot') !== -1 || title.toLowerCase().indexOf('putt') !== -1) {
                // build an object
                var newDeal = {
                    title: title,
                    image: img,
                    price: price,
                    link: link,
                    location,
                    itemId: itemId
                }
                let embed = new MessageBuilder()
                    .setTitle(`Posted In: ${location}`)
                    .setAuthor(newDeal.price)
                    .setURL(newDeal.link)
                    .setDescription(newDeal.title)
                    .setColor('#00b0f4')
                    .setImage(newDeal.image)
                    .setTimestamp();
                try {
                    var badWords = ['looking for', 'wtb', 'buying', 'want to buy', 'anybody have', 'iso', 'in search of', 'studio design', 'special select']

                    if (!sentHooks.includes(newDeal.itemId) && !badWords.some(v => newDeal.title.toLowerCase().includes(v)) && newDeal.price.indexOf("123") == -1 && newDeal.price.indexOf("1,234") == -1 && newDeal.price.indexOf("12,34") == -1) {
                        hookMarketplace.send(embed);
                        sentHooks.push(newDeal.itemId)
                    } else {
                        console.log("Already sent hook for: " + newDeal.itemId)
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

//var DELAY = 280000;
var DELAY = 30000;

var accountLocked = false;
async function scrapeLoop() {
    while (accountLocked == false) {
        // loop through locations
        for (let i = 0; i < fbPages.length; i++) {
            if (accountLocked == true) {
                break
            }
            await scrapePage(fbPages[i]);
            await timer(DELAY);
        }
        for (let i = 0; i < locations.length; i++) {
            if (accountLocked == true) {
                break
            }
            await scrapeMarketplace(locations[i]);
            await timer(DELAY);
        }
    }
}

scrapeLoop();




module.exports = {
    scrapePage
}
