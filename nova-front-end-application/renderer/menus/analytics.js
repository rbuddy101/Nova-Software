try {

const bytenode = require('bytenode');
const v8 = require('v8');
const {
    ipcRenderer,
    electron,
    shell
} = require("electron");

exports.id = "analytics";
exports.hiddenClass = "hidden-right";
exports.getElement = function() {
    return $(`#${ this.id }`);
}

let loaded = false;

// let storedMonitors = JSON.parse(localStorage.getItem('user-settings'))
// storedMonitors.monitors = [{
//     site: 'amazon',
//     link: 'https://discord.com/channels/765316643756048415/811393306873298954'
// },
// {
//     site: 'amazon',
//     link: 'https://discord.com/channels/812497297950507019/844756334150025256'
// }];
// localStorage.setItem('user-settings', JSON.stringify(storedMonitors))

async function loadData(data){
    datelabels = [];
    pricedata = [];
    itemdata = [];
    pricesum = [];
    checkouts = [];
    accounts = [];
    accountcheckouts = [];
    str = '';
    sum = 0.00;
    freebies = {
        totalprice: 0.00,
        totalspent: 0.00,
    }
    for(i in data){
        try{
            date = new Date(parseInt(data[i].time)).toLocaleDateString();
            purchasetotal = typeof data[i].purchasetotal !== 'undefined' && data[i].purchasetotal !== 'undefined' && data[i].purchasetotal != "N/A" && data[i].purchasetotal != "NaN" && data[i].purchasetotal != "" ? data[i].purchasetotal.replace(',','') : '0';
            itemprice = typeof data[i].itemprice !== 'undefined' && data[i].itemprice !== 'undefined' && data[i].itemprice != "N/A" && data[i].itemprice != "NaN" ? Number(data[i].itemprice.replace(/\,|\$/g,'')) : 0;
            itemname = data[i].name;
            account = data[i].acc;
            id = data[i]._id;
            orderid = data[i].order;
			cloud = ''

            if(itemprice > 0 && data[i].site == "freebie"){
                freebies.totalprice += itemprice;
                freebies.totalspent += parseFloat(purchasetotal);
            }

            if(data[i].cloud == 'true'){
                cloud = "cloud-icon";
            }
		
		// Don't show 'undefined' as order id
		orderIdDisplay = orderid
		if(!orderid || typeof orderid == 'undefined' || orderid=='')
			orderIdDisplay = 'N/A'

        str = `
        <tr value="${id}">
            <td class="${cloud}">${date}</td>
            <td>${itemname}</td>
            <td>$${purchasetotal}</td>
            <td>${account}</td>
            <td>${orderIdDisplay}</td>
            <td><button orderid="${orderid}" value="${id}" acc="${account}" style="background:#ff5e00cc;" class="btn btn-primary transaction-button delete-order delete_button"><img width="20px" src="../Assets/img/Delete.svg"></button></td>
        </tr>` + str;
        sum += parseFloat(purchasetotal);
        index = datelabels.indexOf(date);
        if(index != -1){
            pricesum[index] = sum;
            checkouts[index] += 1;
        }else{
            datelabels.push(date);
            pricesum.push(sum);
            checkouts.push(parseInt(i) + 1);
        }
        accIndex = accounts.indexOf(account);
        if(accIndex == -1){
            accounts.push(account);
            accountcheckouts.push(1);
        }
        accountcheckouts[accIndex] += 1;
        pricedata.push(purchasetotal);
        itemdata.push(itemname);
        }catch(err){console.log(err)}
    }

    $("#saved-amount").text(`$${(freebies.totalprice - freebies.totalspent).toFixed(2)}`);

    $('#analyticsTable tbody').text('');
    if(loaded){
        chart1.destroy();
        chart2.destroy();
        chart3.destroy();
    }
    $('#analyticsTable tbody').append(str);

    chartdata = {
        labels: datelabels,
        datasets: [{
            label: 'Total',
            backgroundColor: '#4effad',
            borderColor: '#4effad',
            data: pricesum,
        }]
    };

    chart1 = new Chart(document.getElementById('chart1').getContext('2d'), {
        type: 'line',
        data: chartdata,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            color: '#ffffffcc',
            scales: {
                y: {
                    ticks: {
                        color: '#ffffffcc'
                    }
                },
                x: {
                    ticks: {
                        color: '#ffffffcc'
                    }
                }
            },
            plugins: {
                title: {
                  display: true,
                  text: 'Total Spent',
                  color: '#ffffffcc',
                  font: {
                      weight: 'bold',
                      size: 20
                  }
                },
                legend: {
                    display: false
                }
              }
        }
    })

    chart2 = new Chart(document.getElementById('chart2').getContext('2d'), {
        type: 'line',
        data: {
            labels: datelabels,
            datasets: [{
                label: 'Total',
                backgroundColor: '#00b3ff',
                borderColor: '#00b3ff',
                data: checkouts,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            color: '#ffffffcc',
            scales: {
                y: {
                    ticks: {
                        color: '#ffffffcc'
                    }
                },
                x: {
                    ticks: {
                        color: '#ffffffcc'
                    }
                }
            },
            plugins: {
                title: {
                  display: true,
                  text: 'Total Checkouts',
                  color: '#ffffffcc',
                  font: {
                      weight: 'bold',
                      size: 20
                  }
                },
                legend: {
                    display: false
                }
              }
        }
    })

    chart3 = new Chart(document.getElementById('chart3').getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: accounts,
            datasets: [{
                label: 'Checkouts',
                backgroundColor: [
                    '#00b3ffcc',
                    '#ff36ffcc',
                    '#4effadcc',
                    '#ff5e00cc',
                    '#ff9c00cc'
                  ],
                borderColor: 'rgba(0,0,0,0)',
                data: accountcheckouts,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            color: '#ffffffcc',
            scales: {
                y: {
                    display: false
                },
                x: {
                    display: false
                }
            },
            plugins: {
                title: {
                  display: true,
                  text: 'Checkouts Per Account',
                  color: '#ffffffcc',
                  font: {
                      weight: 'bold',
                      size: 20
                  }
                },
                legend: {
                    display: false
                }
              }
        }
    })
    
    thisanalytics.addButtonFunctions();
    loaded = true;
}

exports.fetchData = async function(){
    novaEmail = JSON.parse(localStorage.getItem('authentication')).email
    ipcRenderer.invoke('fetch-checkouts', novaEmail).then(function(res){
        //thisanalytics.checkoutdata = res;
        loadData(res.checkouts);
        $('#checkout-count').text(res.checkoutcount);
        $('#cart-count').text(res.cartcount);
    })
}

let thisanalytics = this;

exports.contents =
    `
    <div id="${ thisanalytics.id}" class="main-task ${ thisanalytics.hiddenClass}">
       <div>
            <h3 class="inline-item" style="text-align:center;">ANALYTICS</h3>
        </div>
        <div class="main-content-container" style="overflow:hidden;">
        <div id="analytics-top">
            <div id="analytics-top-left">
                <div id="stats-container">
                    <div id="current-stats">
                        <div class="current-stat">
                            <p id="cart-count">0</p>
                            <p>CARTS</p>
                        </div>
                        
                        <div class="current-stat">
                            <p id="checkout-count">0</p>
                            <p>CHECKOUTS</p>
                        </div>
                    </div>
                </div>
                <div id="saved-box">
                    <p id="saved-amount">$0.00</p>
                    <p>TOTAL SAVED</p>
                </div>
            </div>
            <div id="analytics-charts">
                <div class="chart-wrapper">
                    <canvas id="chart1" class="chart"></canvas>
                </div>
            </div>
            </div>
            <div id="analytics-bottom">
            <div id="checkout-logs">
                <table id="analyticsTable" width="100%" cellspacing="0">
                    <thead>
                        <tr>
                            <th style="width:115px">Date</th>
                            <th>Item</th>
                            <th style="width:90px">Price</th>
                            <th style="width:200px">Account</th>
                            <th style="width:175px">Order #</th>
                            <th style="width:50px">Delete</th>
                        </tr>
                    </thead>
                    <tbody>
                    </tbody>
                </table>
            </div>
            <div id="secondary-charts">
            <div class="chart-wrapper" id="chart2-wrapper">
                <canvas id="chart2" class="chart"></canvas>
            </div>
            <div class="chart-wrapper" id="chart3-wrapper">
                <canvas id="chart3" class="chart"></canvas>
            </div>  
            </div>
            <div> 
            </div>
        </div>
    </div>
`;

exports.addEventListeners = function() {
}

exports.addButtonFunctions = function() {
    $('.delete-order').on('click', function () {
        console.log('click')
        id = $(this).attr('value');
        orderid = $(this).attr('orderid');
        acc = $(this).attr('acc');
        ipcRenderer.invoke('cancel-order', JSON.stringify({id: id, orderid: orderid, acc: acc}));
    });
}

exports.instantiate = function(callback) {
    document.menuItems.push(thisanalytics);
    $('.main.wrapper').append(thisanalytics.contents);
    thisanalytics.addEventListeners();
    thisanalytics.fetchData();
    if (callback) {
        setTimeout(function() {
            callback()
        }, 0)
    }
}

exports.showing = false;
exports.show = function(callback) {
    if (thisanalytics.showing === false) {
        try{
        
        if (document.currentOpenWindow) {
            document.currentOpenWindow.hide();
        }
        thisanalytics.fetchData();
        document.currentOpenWindow = thisanalytics;
        thisanalytics.showing = true;
        let analyticsTab = thisanalytics.getElement();
        setTimeout(function() {
            $(analyticsTab[0]).removeClass(`${ thisanalytics.hiddenClass }`)
        }, 100);
    }catch(err){console.log(err)}
    }
    if (callback) {
        return callback
    }
}

exports.hide = function() {
    let analyticsTab = thisanalytics.getElement();
    $(analyticsTab[0]).addClass(`${ thisanalytics.hiddenClass }`);
    thisanalytics.showing = false;
}
}catch(err){
    console.log(err)
}