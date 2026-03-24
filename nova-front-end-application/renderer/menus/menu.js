try {

const bytenode = require('bytenode');
const v8 = require('v8');
exports.id = "main-menu";
exports.hiddenClass = "hidden-left";

let thismenu = this;

exports.getElement = function() {
    return $(`#${ thismenu.id }`);
}
const {
    ipcRenderer,
    BrowserWindowProxy
} = require("electron");
const fs = require('fs')
const tasks = require('./tasks');
const profiles = require('./profiles');
const proxy = require('./proxy');
const settings = require('./settings');
const analytics = require('./analytics');
const donutty = require('donutty')
//const version = JSON.parse(fs.readFileSync('./package.json','utf8')).version;

const os = require('os');
const osu = require('node-os-utils');
const math = require('math');
const { fstat } = require("fs");
const { timer } = require('../../functions/functions');
const cpu = osu.cpu
let platform = process.platform;
exports.contents =
    `
    <div class="main-menu ${ thismenu.hiddenClass}" id="${ thismenu.id}">
        <ul id="menu-list">
           <li><div id="tasks-menu" class="menu-item ico task-ico selected-menu-item">tasks</div></li>
           <li><div id="profiles-menu" class="menu-item ico prof-ico inactive">profiles</div></li>
           <li><div id="proxies-menu" class="menu-item ico prox-ico inactive">proxies</div></li>
           <li><div id="analytics-menu" class="menu-item ico anal-ico inactive">analytics</div></li>
           <li><div id="settings-menu" class="menu-item ico sett-ico inactive">settings</div></li>
        </ul>
        <div class="pc-charts">
        <div class="cpu-chart" id="cpu-chart">
        </div>
        <div class="ram-chart" id="ram-chart">
        </div>
        </div>
        <div class="cpu-counter">
        <h2 id="cpu-usage"></h2>
        <p>CPU</p>
        <p id="mem-percentage"></p>
        <p id=''ram-text>RAM</p>
        <p id="mem-usage"></p>
        <br>
        <p id="active-users"></p>
        <p id="sys-os"></p>
        </div>
    </div>
`;

exports.addEventListeners = function() {
    
    $("#tasks-menu").click(function () {
        $(".menu-item").removeClass("selected-menu-item")
        $("#tasks-menu").addClass("selected-menu-item")
        tasks.show();
    })
    $("#profiles-menu").click(function () {
        $(".menu-item").removeClass("selected-menu-item")
        $("#profiles-menu").addClass("selected-menu-item")
        profiles.show();
    })
    $("#proxies-menu").click(function () {
        $(".menu-item").removeClass("selected-menu-item")
        $("#proxies-menu").addClass("selected-menu-item")
        proxy.show();
    })
    $("#analytics-menu").click(function () {
        $(".menu-item").removeClass("selected-menu-item")
        $("#analytics-menu").addClass("selected-menu-item")
        analytics.show();
    })
    $("#settings-menu").click(function () {
        $(".menu-item").removeClass("selected-menu-item")
        $("#settings-menu").addClass("selected-menu-item")
        settings.show();
    })
}

exports.instantiate = function(callback) {
    return new Promise(function (resolve, reject) {
    $('.main.wrapper').append(thismenu.contents);
    setTimeout(function() {
        callback()
    }, 0)
    resolve(true)
    })
}
exports.show = async function() {
    let menu = thismenu.getElement();
    $(menu).removeClass(`${ thismenu.hiddenClass }`);
    thismenu.cpuUsage();
    //stopStars();
    thismenu.addEventListeners();
    thismenu.osInfo();
    cpu_chart = new Donutty( document.getElementById( "cpu-chart" ), { circle: false, min: 0, max: 100, value: 0, bg: 'rgba(255, 255, 255, 0.05)' });
    ram_chart = new Donutty( document.getElementById( "ram-chart" ), { circle: false, min: 0, max: 100, value: 0, bg: 'rgba(255, 255, 255, 0.05)' });
}
exports.hide = function() {
    let menu = thismenu.getElement();
    $(menu).addClass(`${ thismenu.hiddenClass }`);
}

function returnColor (number) {
    if (number < 20) {
        return '#00b3ffcc'
    } else if (number < 40) {
        return '#4effadcc'
    } else if (number < 60) {
        return '#ff9c00'
    } else if (number < 80) {
        return '#ff5e00cc'
    } else {
        return '#ff1100'
    }
}

exports.cpuUsage = function() {
    setInterval(function() {
        try {
            ipcRenderer.invoke('get-network').then(function(networkStatus) {
                //document.logger(networkStatus.activeUsers)
                try {
                if (networkStatus.activeUsers !== "OFFLINE" && networkStatus.activeUsers > 1) {
                    $('#active-users').text(`🟢 ${networkStatus.activeUsers} Clients`)
                } else {
                    $('#active-users').text(`🔴 Offline`)
                }
            } catch (error) {
                $('#active-users').text(`🔴 Offline`)
            }
                
            })

            cpu.usage().then(function(info) {
                cpu_percent = info
            })
            cpu_usage = parseInt(cpu_percent)
            $('#cpu-usage').text(cpu_usage);
            cpu_chart.setState({value: cpu_usage, color: returnColor(cpu_usage)})
        } catch (error) {
            $('#cpu-usage').text(0);

        } // Try catch required since CPU usage isn't fetched until after 1 second of program initialization
        if (platform != 'darwin') {
            used_mem = ((os.totalmem - os.freemem) / 1073741824)
        } else {
            used_mem = ((os.totalmem - (os.freemem + 5200000000)) / 1073741824)
        }
        total_mem = (os.totalmem / 1073741824)
        
        
        mem_usage = (parseFloat(used_mem).toFixed(1)) + " /" + (math.round(total_mem))
        mem_percentage = parseInt((used_mem / total_mem) * 100)
        $('#mem-usage').text(mem_usage)
        $('#mem-percentage').text(mem_percentage)
        ram_chart.setState({value: mem_percentage, color: returnColor(mem_percentage) })
        if (user_os == "Windows") {
            os_img = "🪟"
        } else if (user_os == "Linux") {
            os_img = "🐧"
        } else {
            os_img = "🍎"
        }
        $('#sys-os').text(document.app_version);

    }, 2000);
}

exports.osInfo = function() {
    switch (platform) {
        case ('win32'):
            user_os = 'Windows'
            break;
        case ('darwin'):
            user_os = 'Mac'
            break;
        case ('linux'):
            user_os = 'Linux'
            break;
    }
    document.logger("user running: " + user_os + " " + document.app_version);
    $('#sys-os').text(user_os + ' ' + document.app_version);
}
}catch(err){
    console.log(err)
}