const bytenode = require('bytenode');
const v8 = require('v8');
const fetch = require('node-fetch');
const fs = require('fs');
const cheerio = require('cheerio');
const UserAgent = require('user-agents');
// Save Session Cookies
const puppeteer = require('puppeteer-extra')

// add stealth plugin and use defaults (all evasion techniques)
const StealthPlugin = require('puppeteer-extra-plugin-stealth')
puppeteer.use(StealthPlugin())

// puppeteer.use(extra_prefs())
// puppeteer.use(Stealth())
// puppeteer.use(require('puppeteer-extra-plugin-anonymize-ua')())
const {
    convertProxy
} = require('./taskFunctions');
const httpsProxyAgent = require("https-proxy-agent");

module.exports = {
    bestbuyLogin,
    bestbuyBrowser,
    generateBestbuyAccount
}

const timer = function(ms){return new Promise(function(res){setTimeout(res, ms);})}

const getChrome = require('../get-chrome')

async function bestbuyLogin(profile) {
    


    task_headlessStatus = true

    default_timeout = 10000 // 10 second timeout
    try {
        try {
            browser = await puppeteer.launch({
                executablePath: getChrome.path,
                headless: false,
                args: [
                    "--no-sandbox",
                    "--disable-setuid-sandbox",
                    "--window-size=1000,600"
                ],
                defaultViewport: null

            });
            page = await browser.newPage();
        } catch (error) {
            console.log(error)
            return {
                status: 'failed-browser'
            }
        }
        console.log('Profile proxy: ' + profile.proxy)
        // if (profile.proxy.indexOf('http://' == -1)) {
        //     console.log('converting proxy: ' + profile.proxy)
        //     profile.proxy = convertProxy(profile.proxy)
        //      // Removes taks proxy to use local host
        // } else if(profile.proxy.indexOf('http://' != -1)) {
        //     console.log('using existing proxy: ' + profile.proxy)
        //     await useProxy(page, profile.proxy); // Removes taks proxy to use local host
        // await useProxy(page, profile.proxy);
        // }
        try {
            if (!profile.proxy || profile.proxy == 'local' || profile.proxy == 'Local Ip' || profile.proxy == 'Local IP') {
                console.log('Using local profile: ' + profile.proxy)
                profile.proxy = 'local'
            } else {
                if (profile.proxy.indexOf('//') != -1) {
                    console.log('Profile using existing proxy: ' + profile.proxy)
                    await useProxy(page, profile.proxy);
                } else if (profile.proxy.indexOf('//') == -1) {
                    console.log('Converting Proxy: ' + profile.proxy)
                    profile.proxy = convertProxy(profile.proxy)
                    console.log('Converted Proxy: ' + profile.proxy)
                    await useProxy(page, profile.proxy);
                }
            }
        } catch (error) {
            console.log(error)
        }
        let email_selector = 'input[type="email"]'
        let password_selector = 'input[type="password"]'
        console.log('Creating Browser with ' + profile.user_agent.type + ' Device Type')
        if (profile.user_agent.type == 'Desktop') {
            profile.user_agent.type = 'desktop'

        } else if (profile.user_agent.type == 'Mobile') {
            email_selector = '#ap_email_login' //not confirmed
            profile.user_agent.type = 'mobile'
        }
        let userAgent = new UserAgent({ deviceCategory: profile.user_agent.type })
        await page.setUserAgent(userAgent.toString());
        try {
            await page.goto('https://www.bestbuy.com/identity/global/signin');
            await page.waitForSelector('button[type="submit"]');
            await page.waitForSelector('input[type="email"]');
            await timer(300)
            await page.type('input[type="email"]', profile.email)
            await timer(300)
            await page.type('input[type="password"]', profile.password)
            await timer(300)
            if (profile.user_agent.type == 'desktop') {
                await page.click('#ca-remember-me')

            } else {
                await page.click('#ca-remember-me') //not confirmed
            }
            await timer(500)
            await page.keyboard.press('Enter')
        } catch (error) {}

        await page.waitForSelector('#gh-search-input', {
            timeout: 180000
        })
        console.log('found selector');

        profile.cookiesObject = await page.cookies()
        profile.cookieString = ''
        profile.sid = ''
        for (i = 0; i < profile.cookiesObject.length; i++) {
            if (profile.sid == '' && profile.cookiesObject[i].name == 'SID') {
                profile.sid = profile.cookiesObject[i].value
            }
            profile.cookieString = profile.cookieString + profile.cookiesObject[i].name + '=' + profile.cookiesObject[i].value + ';'
        }

        let current_status = 'success'
        
        console.log('Session has been saved');
        await browser.close()
        return {
            status: current_status,
            cookie: JSON.stringify(profile.cookiesObject),
            cookieString: profile.cookieString,
            sid: profile.sid,
            proxy: profile.proxy,
            type: profile.type,
            user_agent: userAgent.toString()
        }

    } catch (error) {
        console.log(error)
        console.log('Profile could not log in')
        await browser.close()
        return {
            status: 'failed'
        }
    }
}

async function useBestbuy_cookies(profile) {
    cookiesArr = JSON.parse(profile.cookiesObject);
    if (cookiesArr.length !== 0) {
        for (let cookie of cookiesArr) {
            await page.setCookie(cookie)
        }
        console.log('Session has been loaded in the browser')
        profile.cookies_used_successfully = 'Logged In'
        return {
            status: 'success'
        }
    } else {
        console.log('No login cookies found')
        profile.cookies_used_successfully = 'Logged Out'
        return {
            status: 'failed'
        }
    }

}

async function generateBestbuyAccount(profile) {
    try {


        default_timeout = 10000 // 10 second timeout
        try {
            try {
                browser = await puppeteer.launch({
                    executablePath: getChrome.path,
                    headless: false,
                    args: [
                        "--no-sandbox",
                        "--disable-setuid-sandbox",
                        "--window-size=1000,600"
                    ],
                    defaultViewport: null

                });
                page = await browser.newPage();
            } catch (error) {
                console.log(error)
                return {
                    status: 'failed-browser'
                }
            }
            console.log('Profile proxy: ' + profile.proxy)
            // if (profile.proxy.indexOf('http://' == -1)) {
            //     console.log('converting proxy: ' + profile.proxy)
            //     profile.proxy = convertProxy(profile.proxy)
            //      // Removes taks proxy to use local host
            // } else if(profile.proxy.indexOf('http://' != -1)) {
            //     console.log('using existing proxy: ' + profile.proxy)
            //     await useProxy(page, profile.proxy); // Removes taks proxy to use local host
            // await useProxy(page, profile.proxy);
            // }
            try {
                if (!profile.proxy || profile.proxy == 'local' || profile.proxy == 'Local Ip' || profile.proxy == 'Local IP') {
                    console.log('Using local profile: ' + profile.proxy)
                    profile.proxy = 'local'
                } else {
                    if (profile.proxy.indexOf('//') != -1) {
                        console.log('Profile using existing proxy: ' + profile.proxy)
                        await useProxy(page, profile.proxy);
                    } else if (profile.proxy.indexOf('//') == -1) {
                        console.log('Converting Proxy: ' + profile.proxy)
                        profile.proxy = convertProxy(profile.proxy)
                        console.log('Converted Proxy: ' + profile.proxy)
                        await useProxy(page, profile.proxy);
                    }
                }
            } catch (error) {
                console.log(error)
            }

            console.log('Creating Browser with ' + profile.user_agent.type + ' Device Type')
            if (profile.user_agent.type == 'Desktop') {
                profile.user_agent.type = 'desktop'
            } else if (profile.user_agent.type == 'Mobile') {
                profile.user_agent.type = 'mobile'
            }

            let userAgent = new UserAgent({ deviceCategory: profile.user_agent.type })
            await page.setUserAgent(userAgent.toString());
            try {
                await page.goto('https://www.amazon.com/account');
                await page.waitForSelector("#createAccountSubmit");
                await timer(100)
                await page.click('#createAccountSubmit')
                await timer(100)
                await page.waitForSelector("#ap_email");
                await timer(100)
                await page.type('#ap_email', profile.email)
                await timer(100)
                await page.waitForSelector("#ap_password");
                await page.type('#ap_password', profile.password)
                await timer(100)
                await page.type('#ap_password_check', profile.password)
            } catch (error) {
                console.log(error)
                return {
                    status: 'failed'
                }
            }


            return {
                status: 'success',
                cookie: JSON.stringify(profile.cookiesObjecty),
                cookieString: profile.cookieString,
                sid: profile.sid,
                proxy: profile.proxy,
                type: profile.type,
                user_agent: userAgent.toString()
            }

        } catch (error) {
            console.log(error)
            console.log('Profile could not log in')
            await browser.close()
            return {
                status: 'failed'
            }
        }
    } catch (error) {
        console.log(error)
    }

}

async function bestbuyBrowser(profile) {
    //console.log(profile)
    if (profile.generate == true) {
        try {
            generateBestbuyAccount(profile)
            return { status: 'success'}
        } catch (error) {
            console.log(error)
        }
    } else {
        task_headlessStatus = true

        default_timeout = 10000 // 10 second timeout
        try {
            try {
                browser = await puppeteer.launch({
                    executablePath: getChrome.path,
                    headless: false,
                    args: [
                        "--no-sandbox",
                        "--disable-setuid-sandbox",
                        "--window-size=1000,600"
                    ],
                    defaultViewport: null

                });
                page = await browser.newPage();
            } catch (error) {
                console.log(error)
                return {
                    status: 'failed-browser'
                }
            }


            try {
                await useBestbuy_cookies(profile)
            } catch (error) {
                console.log(error)
                return {
                    status: 'failed-cookies'
                }
            }


            console.log('Profile proxy: ' + profile.proxy)
            // }
            try {
                if (!profile.proxy || profile.proxy == 'local' || profile.proxy == 'Local Ip' || profile.proxy == 'Local IP') {
                    console.log('Using local profile: ' + profile.proxy)
                    profile.proxy = 'local'
                } else {
                    if (profile.proxy.indexOf('//') != -1) {
                        console.log('Profile using existing proxy: ' + profile.proxy)
                        await useProxy(page, profile.proxy);
                    } else if (profile.proxy.indexOf('//') == -1) {
                        console.log('Converting Proxy: ' + profile.proxy)
                        profile.proxy = convertProxy(profile.proxy)
                        await useProxy(page, profile.proxy);
                    }
                }
            } catch (error) {
                console.log(error)
            }

            console.log('Creating Browser with ' + profile.user_agent.type + ' Device Type')
            if (profile.user_agent.type == 'Desktop') {
                profile.user_agent.type = 'desktop'
            } else if (profile.user_agent.type == 'Mobile') {
                profile.user_agent.type = 'mobile'
            }

                    let userAgent = new UserAgent({ deviceCategory: profile.user_agent.type })
        await page.setUserAgent(userAgent.toString());

            await page.goto('https://www.bestbuy.com/site/customer/myaccount');
            return {
                status: 'success',
            }

        } catch (error) {
            console.log(error)
            console.log('Profile Browser Failed')
            await browser.close()
            return {
                status: 'failed'
            }
        }
    }

}