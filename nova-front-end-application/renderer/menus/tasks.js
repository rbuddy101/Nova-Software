try {

const bytenode = require('bytenode');
const v8 = require('v8');
const {
    ipcRenderer,
    BrowserWindowProxy,
    shell
} = require("electron");
const fetch = require('node-fetch');
const tasks = require('./profiles');
const {
    profile
} = require('console');

let thisTasker = this;

async function wait(ms) {
    return new Promise(resolve => {
        setTimeout(resolve, ms);
    });
}
var globalcount = 0;

function getFormattedTime(date) {
    var d = date || new Date();
    var z = n => ('0' + n).slice(-2);
    var zz = n => ('00' + n).slice(-3);
    return `${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}.${zz(d.getMilliseconds())}`;
}

// DB helper functions
let db = null;
let objectStore = null;
let DBOpenReq = indexedDB.open('tasksDB', 7);
document.productSkus = [];
// array for storing objects in memory instead of iterating through render objects

DBOpenReq.addEventListener('error', (err) => {
    //Error occurred while trying to open DB
    console.warn(err);
});
DBOpenReq.addEventListener('success', (ev) => {
    //DB has been opened... after upgradeneeded
    db = ev.target.result;
    console.log('success', db);

});
DBOpenReq.addEventListener('upgradeneeded', (ev) => {
    //first time opening this DB
    //OR a new version was passed into open()
    db = ev.target.result;
    let oldVersion = ev.oldVersion;
    let newVersion = ev.newVersion || db.version;
    if (db.objectStoreNames.contains('tasksStore')) {
        db.deleteObjectStore('tasksStore');
    }
    console.log('DB updated from version', oldVersion, 'to', newVersion);
    console.log('upgrade', db);
    if (!db.objectStoreNames.contains('tasksStore')) {
        objectStore = db.createObjectStore('tasksStore', {
            autoIncrement: true,
        });
    }
});

function makeTX(storeName, mode) {
    let tx = db.transaction(storeName, mode);
    tx.onerror = (err) => {
        console.warn(err);
    };
    return tx;
}
const timer = function (ms) {
    return new Promise(function (res) {
        setTimeout(res, ms);
    })
}
// load all tasks from database (run at application start)
async function loadTasksTable() {
    return new Promise(async function (resolve, reject) {
        let taskItems = [];
        document.novatasks = [];
        let tx = await makeTX('tasksStore', 'readwrite');
        let store = await tx.objectStore('tasksStore');
        let request = await store.openCursor();

        request.addEventListener('success', function (tx) {
            let cursor = tx.target.result;
            if (cursor) {
                let key = cursor.primaryKey;
                let value = cursor.value;
                value.id = key.toString();
                taskItems.push(value);
                cursor.continue();
            } else {
                console.log('finished gathering tasks from DB... Now creating work items.');
                let length = taskItems.length;
                let currentIteration = 0;
                //   console.log(taskItems);
                if (taskItems.length > 0) {
                    taskItems.forEach(function (task) {
                        currentIteration++;
                        //   console.log('working on item ' + task.id);
                        document.novatasks.push(new NovaTask(task, thisTasker));
                        if (currentIteration == length) {
                            //   console.log('done.');
                            resolve(true)
                        }
                    });
                } {
                    resolve(true)
                }
                console.log('rendering main window...');
                setTimeout(function () {
                    ipcRenderer.invoke('done-loading');
                }, 0);
            }
        });

    });
}

// add new tasks to the database
function addNewTaskDB(task) {
    return new Promise(function (resolve, reject) {
        let tx = makeTX('tasksStore', 'readwrite');
        tx.oncomplete = function (ev) {
            //console.log('Db Transaction Complete');
        };
        delete task.id;
        delete task.index;
        let store = tx.objectStore('tasksStore');
        let request = store.add(task);
        request.onsuccess = function (ev) {
            let key = ev.target.result
            string = key.toString();
            resolve(string)
        };
        request.onerror = function (err) {
            reject(function () {
                console.log('failed to add a task')
            })
        };
    })
};

// remove task from the database
function removeTaskDB(taskid) {
    return new Promise(function (resolve, reject) {
        let tx = makeTX('tasksStore', 'readwrite');
        tx.oncomplete = function (ev) {
            //   console.log('db transaction complete');
            //buildList()
        };

        let store = tx.objectStore('tasksStore');
        int = parseInt(taskid);
        let request = store.delete(int);
        request.onsuccess = function (ev) {
            resolve(function () {
                //   console.log('successfully removed a task')
            })
        };
        request.onerror = function (err) {
            reject(function () {
                console.log('failed to remove a task')
            })
        };
    })
};

// add new tasks to the database
function saveTaskDB(task) {
    return new Promise(function (resolve, reject) {
        let key = task.id;
        let tx = makeTX('tasksStore', 'readwrite');
        tx.oncomplete = function (ev) {
            //   console.log(ev);
            //buildList()
        };
        delete task.id;
        delete task.index;
        let store = tx.objectStore('tasksStore');
        let taskID = parseInt(key)
        //  console.log(typeof taskID + " " + taskID)
        let request = store.put(task, taskID);
        request.onsuccess = function (ev) {
            resolve(function () {
                //   console.log('successfully updated task ' + task.id)
            })
        };
        request.onerror = function (err) {
            reject(function () {
                console.log('failed to update task ' + task.id)
            })
        };
    })
};

function deleteAllTasksDB() {
    return new Promise(function (resolve, reject) {
        let tx = makeTX('tasksStore', 'readwrite');
        tx.oncomplete = function (ev) {
            //   console.log(ev);
            //buildList()
        };
        let store = tx.objectStore('tasksStore');
        let request = store.clear();
        request.onsuccess = function (ev) {
            resolve(function () {
                //  console.log('successfully cleared task database')
            })
        };
        request.onerror = function (err) {
            reject(function () {
                console.log('failed attempt to clear task database')
            })
        };
    })

}
var taskQueue = []
class NovaTask {
    constructor(task, tasker) {
        this.id = task.id;
        this.sku = task.sku;
        this.offerID = task.offerID;
        this.mode = task.mode || 'Cloud'
        this.site = task.site;
        this.product_description = task.product_description;
        this.billing_profile = task.billing_profile;
        this.proxy_list = task.proxy_list;
        this.photo = task.photo;
        this.watch_price = task.watch_price;
        this.current_price = task.current_price;
        this.item_quantity = task.item_quantity;
        this.sku_verified = task.sku_verified;
        this.status = task.status || 'idle';
        this.min_delay = task.min_delay;
        this.max_delay = task.max_delay;
        this.smile = task.smile;
        this.endless = task.endless;
        this.max_cart_attempts = task.max_cart_attempts;
        this.max_checkout_attempts = task.max_checkout_attempts;
        this.attempts_delay = task.attempts_delay;
        this.threads = task.threads;
        this.tasker = tasker;
        this.visible = true;
        this.freebie = task.freebie;
        this.private = task.private || false
    }
    start(isAll, skuViewed) {
        if (this.status == "Idle" || this.status == "idle" || this.status == 'Queued') {
            let profileClone = jQuery.extend(true, {}, this);
            profileClone.billing_profile = document.novaprofiles[this.billing_profile.id];
            if (!profileClone.billing_profile) {
                //   console.log("Deleting task for profile")
                this.delete();
                return;
            }
            if (!skuViewed) {

            } else {
                //  console.log('updating front-end')
                $(`#status-${this.id}`).text('Monitoring Cloud')
                $(`#status-${this.id}`).css('color', '#6eeeff');
                $(`#start-${this.id}`).addClass('pressed-square-button');
                $(`#stop-${this.id}`).removeClass('pressed-square-button');
            }

            // let startButton = document.getElementById('start-' + this.id)
            // let stopButton = document.getElementById('stop-' + this.id)
            // let settingsButton = document.getElementById('settings-' + this.id)
            // let deleteButton = document.getElementById('delete-' + this.id)
            // let taskStatus = document.getElementById('status-' + this.id)
            // // settingsButton.style.display = 'none';
            // // deleteButton.style.display = 'none';
            // stopButton.classList.remove('pressed-square-button');
            // startButton.classList.add('pressed-square-button');
            // taskStatus.innerHTML = "<span class='color-blue'>Monitoring Cloud</span>";
            this.status = 'Running';
            this.advancedStatus = 'Monitoring Cloud';
            if (this.proxy_list.name == 'Local IP') {
                profileClone.proxy_list = {
                    name: 'Local IP'
                };
            } else {
                profileClone.proxy_list = document.nova_proxys[this.proxy_list.id];
            }

            //console.log(profileClone);
            (async function (data) {
                let new_billing = {
                    addressID: data.billing_profile.addressID,
                    cookiesObject: data.billing_profile.cookiesObject,
                    card_expiration: data.billing_profile.card_expiration,
                    card_number: data.billing_profile.card_number,
                    card_security: data.billing_profile.card_security,
                    card_type: data.billing_profile.card_type,
                    cookieString: data.billing_profile.cookieString,
                    domain: data.billing_profile.domain,
                    email: data.billing_profile.email,
                    first_name: data.billing_profile.first_name,
                    module: data.billing_profile.module,
                    proxy: data.billing_profile.proxy,
                    sid: data.billing_profile.sid,
                    state: data.billing_profile.state,
                    status: data.billing_profile.status,
                    street: data.billing_profile.street,
                    type: data.billing_profile.type,
                    unit: data.billing_profile.unit,
                    user_agent: data.billing_profile.user_agent,
                    zip: data.billing_profile.zip,
                    id: data.billing_profile.id,
                    index: data.billing_profile.index
                }
                let new_task = {
                    id: data.id,
                    sku: data.sku,
                    offerID: data.offerID,
                    mode: data.mode,
                    site: data.site,
                    private: data.private || false,
                    product_description: data.product_description,
                    billing_profile: new_billing,
                    proxy_list: data.proxy_list,
                    photo: data.photo,
                    watch_price: data.watch_price,
                    current_price: data.current_price,
                    item_quantity: data.item_quantity,
                    sku_verified: data.sku_verified,
                    status: data.status,
                    min_delay: data.min_delay,
                    max_delay: data.max_delay,
                    smile: data.smile,
                    endless: data.endless,
                    max_cart_attempts: data.max_cart_attempts,
                    max_checkout_attempts: data.max_checkout_attempts,
                    attempts_delay: data.attempts_delay,
                    threads: data.threads,
                    freebie: data.freebie,
                }
                if (!isAll) {
                    //   console.log("Is not all")
                    let results = await JSON.stringify(new_task);
                    let taskResults = await ipcRenderer.invoke('start-task', results);
                    return results
                } else {
                    //   console.log("Is all")

                    // console.log(new_task)
                    taskQueue.push(new_task)
                    return true
                }

            })(profileClone).then(
                profileClone = null
                // console.log(`Time to finish: ${Math.floor((Date.now()-timer))}`)
            )
        } else {
            console.log('Attempting to start a task which is not idle.')
        }
    }
    stop(frontOnly, skuViewed) {
        const id = this.id
        if (!skuViewed) {

        } else {
            $(`#status-${this.id}`).css('color', 'white');
            $(`#start-${this.id}`).removeClass('pressed-square-button');
            $(`#stop-${this.id}`).addClass('pressed-square-button');
        }
        if (frontOnly) {
            $(`#row-${id} .square_button`).removeClass('pressed-square-button');
            $(`#row-${id} .stop_button`).addClass('pressed-square-button');
            $(`#row-${id} .task-status`).text('Idle');
            this.status = "idle";
            this.advancedStatus = 'Idle';
        } else {
            this.status = "idle";
            this.advancedStatus = 'Idle';
            $(`#row-${id} .square_button`).removeClass('pressed-square-button');
            $(`#row-${id} .stop_button`).addClass('pressed-square-button');
            //$(`#row-${id} .task-status`).text('Stopping');
            let thisTasker2 = this;
            (async function (data) {
                let results = await JSON.stringify(data);
                return await results
            })(this).then(results => {
                ipcRenderer.invoke('stop-task', results).then(function (ipcResults) {
                    //console.log(ipcResults)
                    thisTasker2.status = 'idle';
                    thisTasker2.advancedStatus = 'Idle';
                    $(`#row-${thisTasker2.id} .task-status`).text('Idle');
                })
            });
        }
    }
    settings() {
        let id = this.id;
        let taskStatus = document.getElementById('status-' + this.id);
        taskStatus.innerHTML = "In Settings";
        // console.log('launching settings for task ' + this.id)
        this.status = 'In settings';
        this.stop();
        $(`#row-` + id + ` .square_button`).removeClass('pressed-square-button');
        $(`#row-` + id + ` .settings_button`).addClass('pressed-square-button');
        $(`#row-` + id + ` .task-status`).text('Editing');
        this.tasker.showModal("edit", this)
        $('.select-profile').show();
        $('.form-sections').css({
            'gap': '0',
            'flex-direction': 'column-reverse'
        });
        $("#edit-items").parent().hide();
        $("#item-list-container").hide();
    }
    delete(isLoop) {
        try {
            if ($(`.SiteTable[data-module="${this.site.toLowerCase()}"] > div.site-stats > div.site-tasks > h4`).text() > 1) {
                $(`.SiteTable[data-module="${this.site.toLowerCase()}"] > div.site-stats > div.site-tasks > h4`).text(Number($(`.SiteTable[data-module="${this.site.toLowerCase()}"] > div.site-stats > div.site-tasks > h4`).text()) - 1);
            } else if ($(`.SiteTable[data-module="${this.site.toLowerCase()}"] > div.site-stats > div.site-tasks > h4`).text() == 1) {
                $(`.SiteTable[data-module="${this.site.toLowerCase()}"] > div.site-stats > div.site-tasks > h4`).text(Number($(`.SiteTable[data-module="${this.site.toLowerCase()}"] > div.site-stats > div.site-tasks > h4`).text()) - 1);
                $(`.SiteTable[data-module="${this.site.toLowerCase()}"]`).addClass('hidden');
            }

            console.log('Stopping Task from delete function')
            this.stop();

            // taskStatus.innerHTML = "Deleting";
            // console.log(taskStatus.innerHTML);
            //Stop task
            ipcRenderer.invoke('stop-task', JSON.stringify(this)),
                // console.log("Done stopping task"),
                $(`#row-${this.id}`).remove()
            if (Number($(`#${this.sku}> div.sku-left > div.sku-stats > div.sku-tasks > h4`).text()) > 1) {
                $(`#${this.sku}> div.sku-left > div.sku-stats > div.sku-tasks > h4`).text(Number($(`#${this.sku}> div.sku-left > div.sku-stats > div.sku-tasks > h4`).text()) - 1);

            } else {
                $(`.SiteTable[data-module="${this.site.toLowerCase()}"] > div.site-stats > div.site-tasks > h4`).css('color', 'white')
                $(`#${this.sku}`).remove()
                skusList.splice(skusList.indexOf(this.sku), 1);
            }

            if (Number($(`#${this.site + '-' + this.billing_profile.id}> div.sku-left > div.sku-stats > div.sku-tasks > h4`).text()) > 1) {
                $(`#${this.site + '-' + this.billing_profile.id}> div.sku-left > div.sku-stats > div.sku-tasks > h4`).text(Number($(`#${this.site + '-' + this.billing_profile.id}> div.sku-left > div.sku-stats > div.sku-tasks > h4`).text()) - 1);

            } else {
                $(`#${this.site + '-' + this.billing_profile.id}SiteTable > div.site-stats > div.site-tasks > h4`).css('color', 'white')
                $(`#${this.site + '-' + this.billing_profile.id}`).remove()
                profilesList.splice(profilesList.indexOf(this.billing_profile.id), 1);
            }
            //Delete
            if (!isLoop) {
                this.tasker.deleteTask(this.id) //first, delete it from the backend
            }

        } catch (error) {
            console.log(error)
        }
        // console.log("Done deleting task")
    }
    refresh() {
        // console.log('refreshing task ' + this.id)
        $(`#row-${this.id} .square_button`).removeClass('pressed-square-button');
        $(`#row-${this.id} .refresh_button`).addClass('pressed-square-button');
        $(`#row-${this.id} .task-status`).text('Reloading');
    }
}

exports.showing = false;
// empty variable to eventually save the dom table for all the tasks
let task_DOM_items;

// check if indexer exists, if not create it.
if (localStorage.getItem("task-indexer") === null) {
    localStorage.setItem('task-indexer', "-1");
}
if (localStorage.getItem("task-items") === null) {
    localStorage.setItem('task-items', "[]");
}

thisTasker.getUniqueValue = function () {
    // creates and returns a new value everytime it is run
    value = parseInt(localStorage.getItem("task-indexer")) + 1;
    localStorage.setItem('task-indexer', `${value}`);
    return value;
}

// the id of the menu
exports.id = "tasks";

// where i want the menu to come out of and show at loading
exports.hiddenClass = "hidden-right";

// this helps keep track of the latest task id alternatively just create another storage key and keep incrementing that.
exports.getNewId = function () {
    return false;
}

// gets the dom element of the menu
exports.getElement = function () {
    return $(`#${ thisTasker.id }`);
}

// node structure for the element
exports.contentsOld =
    `
    <div id="${thisTasker.id}" class="main-task ${thisTasker.hiddenClass}">
        <div>
        <h3 class="inline-item">TASKS</h3><button id="start_all" class="inline-item btn btn-secondary btn-small">Start All</button><button id="stop_all" class="inline-item btn btn-secondary btn-small">Stop All</button><button id="edit_all" class="inline-item btn btn-secondary btn-small">Edit All</button><button id="delete_all" class="inline-item btn btn-secondary btn-small">Delete All</button><button id="add-new-task" class="inline-item btn btn-secondary btn-small">+</button><!--<button class="inline-item btn btn-secondary btn-small" id="profile-presets">Presets</button><button id="import-tasks" class="inline-item btn btn-secondary btn-small">Import</button><button id="export-tasks" class="inline-item btn btn-secondary btn-small">Export</button>--> 
        <input style="padding:10px; border-radius:5px; border:none; margin-left:15px; background-color: rgba(255,255,255, 0.1); color: white;" placeholder="Search" id="task-search" type="text"></input>
        <div class= "sort-labels" style="margin-left:10px; display:inline;">
        <span class="label">ID</span><input checked class="checkbox" value="1" id="table-id" type="checkbox"></input>
        <span class="label">| Site</span><input checked class="checkbox" value="2" id="table-site" type="checkbox"></input>
        <span class="label">| Sku</span><input checked class="checkbox" value="3" id="table-sku" type="checkbox"></input>
        <span class="label">| Name</span><input checked class="checkbox" value="4" id="table-name" type="checkbox"></input>
        <span class="label">| Profile</span><input checked class="checkbox" value="5" id="table-prof" type="checkbox"></input>
        <span class="label">| Proxy</span><input checked class="checkbox" value="6"  id="table-proxy" type="checkbox"></input>
        <span class="label">| Mode</span><input checked class="checkbox" value="7" id="table-mode" type="checkbox"></input>
        <span class="label">| Watch</span><input checked class="checkbox" value="8" id="table-watch" type="checkbox"></input>
        <span class="label">| Status</span><input checked class="checkbox" value="9" id="table-stat" type="checkbox"></input>
        <span class="label">| Controls</span><input checked  class="checkbox" value="10" id="table-ctrl" type="checkbox"></input>
        </div>
        </div>
        <div class="main-content-container">
            <table class="table table-bordered" id="dataTable" width="100%" cellspacing="0">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Site</th>
                        <th>SKU</th>
                        <th>Item Name</th>
                        <th>Profile</th>
                        <th>Proxy List</th>
                        <th>Mode</th>
                        <th>Watch $</th>
                        <th>Status</th>
                        <th>Controls</th>
                    </tr>
                </thead>
                <tbody id="task-list">                  
                </tbody>
            </table>
        </div>
    </div>
    <style>
    </style>
`;

document.amazonTasks = {
    total: 0,
    carted: 0,
    checkouts: 0,
    visible: ''
}
document.amazoncaTasks = {
    total: 0,
    carted: 0,
    checkouts: 0,
    visible: ''
}
document.amazonukTasks = {
    total: 0,
    carted: 0,
    checkouts: 0,
    visible: ''
}
document.amazonjpTasks = {
    total: 0,
    carted: 0,
    checkouts: 0,
    visible: ''
}
document.amazonitTasks = {
    total: 0,
    carted: 0,
    checkouts: 0,
    visible: ''
}
document.walmartTasks = {
    total: 0,
    carted: 0,
    checkouts: 0,
    visible: ''
}
document.freebieTasks = {
    total: 0,
    carted: 0,
    checkouts: 0,
    visible: ''
}
exports.contents = function () {


    document.novatasks.forEach(function (task) {
        try {
        var key = task.site.toLowerCase() + 'Tasks'
        document[key].total++;
        switch (task.status) {
            case 'Carted':
                document[key].carted++;
                break;

            case 'Success':
                document[key].checkouts++;
                break;
        }
    } catch (e) {
        console.log(e)
    }

    })
    Object.keys(document).forEach(function (x) {
        if (x.includes('Tasks')) {
            if (typeof document[x].total !== 'undefined' && document[x].total == 0) {
                document[x].visible = 'hidden';
            }
        }
    })
    return `
    <div id="${thisTasker.id}" class="main-task ${thisTasker.hiddenClass}">
        <div class="task-top-bar">
        <h3 class="inline-item">TASKS</h3>
        <button id="start_all" title="Start all Tasks" class="tooltips inline-item btn btn-secondary btn-small"><img class="btnimg" src="../Assets/img/start_tasks.svg"/></button>
        <button id="stop_all" title="Stop all Tasks" class="tooltips inline-item btn btn-secondary btn-small"><img class="btnimg" src="../Assets/img/stop_tasks.svg"/></button>
        <button id="edit_all" title="Edit all Tasks" class="tooltips inline-item btn btn-secondary btn-small"><img class="btnimg" src="../Assets/img/edit_tasks.svg"/></button>
        <button id="delete_all" title="Delete all Tasks" class="tooltips inline-item btn btn-secondary btn-small"><img class="btnimg" src="../Assets/img/delete_tasks.svg"/></button>
        <button id="add-new-task" title="Create a New Task" class="tooltips inline-item btn btn-secondary btn-small"><img class="btnimg" src="../Assets/img/add_task.svg"/></button>
        <!--<button class="inline-item btn btn-secondary btn-small" id="profile-presets">Presets</button><button id="import-tasks" class="inline-item btn btn-secondary btn-small">Import</button><button id="export-tasks" class="inline-item btn btn-secondary btn-small">Export</button>--> 
        <input style="padding:10px; border-radius:5px; border:none; margin-left:15px; background-color: rgba(255,255,255, 0.1); color: white;" placeholder="Search" id="task-search" type="text"></input>
        <div class ="slider-content-tasks">
        <label title="Switch view mode between<br><strong>List</strong> or <strong>Profile Grouped</strong>" class="switch tooltips" id='viewTaskSlider'>
            <input id="view-by-setting" type="checkbox">
            <span class="slider round"></span>
            </label>
            <div class ="slider-photos">
            <img class = "slider-photo-sku" src="../Assets/img/tasks.svg" alt="Amazon US" >
            <img class = "slider-photo-profile" src="../Assets/img/profiles.svg" alt="Amazon US" >
            </div>
        </div>
        </div>
        <div class="main-task-content-container">
            <div class="active-site-container" id="siteTable">
            <div class="task-summary-container" id="taskSummary">
            </div>
                <div class="site-container ${document.amazonTasks.visible} SiteTable" onclick="" id="SiteTable" data-module="amazon">
                    <div class="site-logo">
                        <img class="site-photo" src="../Assets/img/Amazon_logo.svg" alt="Amazon US"  >
                    </div>
                    <div class="site-stats">
                        <div class="site-tasks">
                            <img class="site-stat-photo" src="../Assets/img/activetasks.svg" alt="Amazon US" >
                            <h4>${document.amazonTasks.total}</h4>
                        </div>
                        <div class="site-carts">
                            <img class="site-stat-photo" src="../Assets/img/cartedtasks.svg" alt="Amazon US"  >
                            <h4>${document.amazonTasks.carted}</h4>
                        </div>
                        <div class="site-checkouts">
                            <img class="site-stat-photo" src="../Assets/img/successtasks.svg" alt="Amazon US" >
                            <h4>${document.amazonTasks.checkouts}</h4>
                        </div>
                    </div>
                </div>
                <div class="site-container ${document.amazoncaTasks.visible} SiteTable" onclick="" id="SiteTable" data-module="amazonca">
                    <div class="site-logo">
                        <img class="site-photo" src="../Assets/img/Amazon_logoCA.svg" alt="Amazon CA"  >
                    </div>
                    <div class="site-stats">
                        <div class="site-tasks">
                            <img class="site-stat-photo" src="../Assets/img/activetasks.svg" alt="Amazon CA" >
                            <h4>${document.amazoncaTasks.total}</h4>
                        </div>
                        <div class="site-carts">
                            <img class="site-stat-photo" src="../Assets/img/cartedtasks.svg" alt="Amazon CA"  >
                            <h4>${document.amazoncaTasks.carted}</h4>
                        </div>
                        <div class="site-checkouts">
                            <img class="site-stat-photo" src="../Assets/img/successtasks.svg" alt="Amazon CA" >
                            <h4>${document.amazoncaTasks.checkouts}</h4>
                        </div>
                    </div>
                </div>
                <div class="site-container ${document.amazonukTasks.visible} SiteTable" onclick="" id="SiteTable" data-module="amazonuk">
                    <div class="site-logo">
                        <img class="site-photo" src="../Assets/img/Amazon_logoUK.svg" alt="Amazon UK"  >
                    </div>
                    <div class="site-stats">
                        <div class="site-tasks">
                            <img class="site-stat-photo" src="../Assets/img/activetasks.svg" alt="Amazon UK" >
                            <h4>${document.amazonukTasks.total}</h4>
                        </div>
                        <div class="site-carts">
                            <img class="site-stat-photo" src="../Assets/img/cartedtasks.svg" alt="Amazon UK"  >
                            <h4>${document.amazonukTasks.carted}</h4>
                        </div>
                        <div class="site-checkouts">
                            <img class="site-stat-photo" src="../Assets/img/successtasks.svg" alt="Amazon UK" >
                            <h4>${document.amazonukTasks.checkouts}</h4>
                        </div>
                    </div>
                </div>
                <div class="site-container ${document.amazonjpTasks.visible} SiteTable" onclick="" id="SiteTable" data-module="amazonjp">
                    <div class="site-logo">
                        <img class="site-photo" src="../Assets/img/Amazon_logoJP.svg" alt="Amazon JP"  >
                    </div>
                    <div class="site-stats">
                        <div class="site-tasks">
                            <img class="site-stat-photo" src="../Assets/img/activetasks.svg" alt="Amazon JP" >
                            <h4>${document.amazonjpTasks.total}</h4>
                        </div>
                        <div class="site-carts">
                            <img class="site-stat-photo" src="../Assets/img/cartedtasks.svg" alt="Amazon JP"  >
                            <h4>${document.amazonjpTasks.carted}</h4>
                        </div>
                        <div class="site-checkouts">
                            <img class="site-stat-photo" src="../Assets/img/successtasks.svg" alt="Amazon JP" >
                            <h4>${document.amazonjpTasks.checkouts}</h4>
                        </div>
                    </div>
                </div>
                <div class="site-container ${document.amazonitTasks.visible} SiteTable" onclick="" id="SiteTable" data-module="amazonit">
                    <div class="site-logo">
                        <img class="site-photo" src="../Assets/img/Amazon_logoIT.svg" alt="Amazon IT"  >
                    </div>
                    <div class="site-stats">
                        <div class="site-tasks">
                            <img class="site-stat-photo" src="../Assets/img/activetasks.svg" alt="Amazon IT" >
                            <h4>${document.amazonitTasks.total}</h4>
                        </div>
                        <div class="site-carts">
                            <img class="site-stat-photo" src="../Assets/img/cartedtasks.svg" alt="Amazon IT"  >
                            <h4>${document.amazonitTasks.carted}</h4>
                        </div>
                        <div class="site-checkouts">
                            <img class="site-stat-photo" src="../Assets/img/successtasks.svg" alt="Amazon IT" >
                            <h4>${document.amazonitTasks.checkouts}</h4>
                        </div>
                    </div>
                </div>
                <div class="site-container ${document.walmartTasks.visible} SiteTable" onclick="" id="SiteTable" data-module="walmart">
                    <div class="site-logo">
                        <img class = "site-photo" src="../Assets/img/Walmart_logo.svg" alt="Amazon US" >
                    </div>
                    <div class="site-stats">
                        <div class="site-tasks">
                            <img class = "site-stat-photo" src="../Assets/img/activetasks.svg" alt="Amazon US"  >
                            <h4>${document.walmartTasks.total}</h4>
                        </div>
                        <div class="site-carts">
                            <img class = "site-stat-photo" src="../Assets/img/cartedtasks.svg" alt="Amazon US">
                            <h4>${document.walmartTasks.carted}</h4>
                        </div>
                        <div class="site-checkouts">
                            <img class = "site-stat-photo" src="../Assets/img/successtasks.svg" alt="Amazon US">
                            <h4>${document.walmartTasks.checkouts}</h4>
                        </div>
                    </div>
                </div>
                <div class="site-container ${document.freebieTasks.visible} SiteTable" onclick="" id="SiteTable" data-module="freebie">
                    <div class="site-logo">
                        <img class = "site-photo" src="../Assets/img/freebie.svg" alt="Freebies" style="width:50px!important; height:50px!important;" >
                    </div>
                    <div class="site-stats">
                        <div class="site-tasks">
                            <img class = "site-stat-photo" src="../Assets/img/activetasks.svg" alt="Freebies"  >
                            <h4>${document.freebieTasks.total}</h4>
                        </div>
                        <div class="site-carts">
                            <img class = "site-stat-photo" src="../Assets/img/cartedtasks.svg" alt="Freebies">
                            <h4>${document.freebieTasks.carted}</h4>
                        </div>
                        <div class="site-checkouts">
                            <img class = "site-stat-photo" src="../Assets/img/successtasks.svg" alt="Freebies">
                            <h4>${document.freebieTasks.checkouts}</h4>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="sku-summary-container skuSummary" id="skuSummary" data-module="amazon">

            </div>
            <div class="sku-summary-container skuSummary" id="skuSummary" data-module="amazonca">

            </div>
            <div class="sku-summary-container skuSummary" id="skuSummary" data-module="amazonuk">

            </div>
            <div class="sku-summary-container skuSummary" id="skuSummary" data-module="amazonjp">

            </div>
            <div class="sku-summary-container skuSummary" id="skuSummary" data-module="amazonit">

            </div>
            <div class="sku-summary-container skuSummary" id="skuSummary" data-module="walmart">

            </div>
            <div class="sku-summary-container skuSummary" id="skuSummary" data-module="freebie">

            </div>
            <div class="sku-summary-container profileSummary" id="profileSummary" data-module="amazon">
            <h4>Amazon US Profiles</h4>
            </div>
            <div class="sku-summary-container profileSummary" id="profileSummary" data-module="amazonca">
            <h4>Amazon CA Profiles</h4>
            </div>
            <div class="sku-summary-container profileSummary" id="profileSummary" data-module="amazonuk">
            <h4>Amazon UK Profiles</h4>
            </div>
            <div class="sku-summary-container profileSummary" id="profileSummary" data-module="amazonjp">
            <h4>Amazon JP Profiles</h4>
            </div>
            <div class="sku-summary-container profileSummary" id="profileSummary" data-module="amazonit">
            <h4>Amazon IT Profiles</h4>
            </div>
            <div class="sku-summary-container profileSummary" id="profileSummary" data-module="walmart">
            <h4>Walmart Profiles</h4>
            </div>
            <div class="sku-summary-container profileSummary" id="profileSummary" data-module="freebie">
            <h4>Freebie Profiles</h4>
            </div>
            <div class="sku-tasks-content-container">
            <div id="tasks-container-info">
                <div class="item-info">
                    <div style="display:inline-block; vertical-align:middle; margin-right:5px;">
                        <img src="" onerror="javascript:this.src='https://novaauth.com/images/misc_placeholder.svg'">
                    </div>
                    <div style="display:inline-block; vertical-align:middle; text-align:left; padding:5px;">
                        <h1 style="text-shadow: 0px 0px 30px #00adff;"></h1>
                        <h5 letter-spacing:2px;></h5>
                    </div>
                    
                </div>
                <div class="profile-info" style="padding:30px;">
                    <h1></h1>
                </div>
            </div>
            <table class="table table-bordered" id="dataTable" width="100%" cellspacing="0">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>SKU</th>
                        <th>Item Name</th>
                        <th>Profile</th>
                        <th>Proxy List</th>
                        <th>Status</th>
                        <th>Controls</th>
                    </tr>
                </thead>
                <tbody id="task-list">                  
                </tbody>
            </table>
        </div>
        </div>
    </div>
    <style>
    </style>
`
}

let skusList = []
let profilesList = []
let currentSite = 'amazon'


// add event listeners for all items
exports.addButtonFunctions = function () {
    let tasker = thisTasker;
    let findTask = thisTasker.findNovaTask;
    let addTask = thisTasker.addTask;

    $('#edit-items').click(function (e) {
        $('#item-list-container').show();
    })
    $('#copy-items').click(function (e) {
        $(`#item-list input:checked`).prop('checked', false).parent().parent().css({
            "background-color": ""
        });
        var selectedProfile = $('#account-profile-copy').val();
        document.novatasks.forEach(function (task) {
            if (task.billing_profile.id == selectedProfile) {
                $(`.item-row[data-site="${task.site.toLowerCase()}"] input[value="${task.sku}"]`).prop('checked', true).parent().parent().css({
                    "background-color": "#222222"
                });
            };
        })
        itemSelectedCount();
    })
    $('#item-list-bg').click(function (e) {
        $('#item-list-container').hide();
        itemSelectedCount();
    })
    $('#item-list-done').click(function (e) {
        $('#item-list-container').hide();
        itemSelectedCount();
    })
    $('.items-close').click(function (e) {
        $('#item-list-container').hide();
        itemSelectedCount();
    })

    $('#add-new-task').click(function (e) {
        if (tasks.storage.length > 0) {
            thisTasker.showModal("add");
            checkFormValues();
        } else {
            ipcRenderer.invoke('error-login', 'You will need some profiles before you are able to create tasks...');
        }
    });

    $('select[name="module-selection"').on('change', function (e) {
        console.log('changed')
        $('select#account-profile').empty();
        $('select#account-profile-copy').empty();
        var optionSelected = $('select[name="module-selection"] option:selected', this);
        var valueSelected = this.value.toLowerCase();
        $('select#proxy-group').empty();
        if (valueSelected.includes('mazon')) {
            $('select#proxy-group').append(`<option data-name="Local IP" class="local-ip" value="Local IP">Local IP</option>`);

            $('.freebie-options').hide();
            $('.select-profile-copy').show();
            $('#endless').show();
            $('.endless-text').show();
            $('#smile').show();
            $('.smile-text').show();
        } else if(valueSelected.toLowerCase() == 'walmart') {
            $('.freebie-options').hide();
            $('.select-profile-copy').show();
            $('#endless').show();
            $('.endless-text').show();
            $('#smile').hide();
            $('.smile-text').hide();
        } else if(valueSelected.toLowerCase() == 'freebie') {
            $('select#proxy-group').append(`<option data-name="Local IP" class="local-ip" value="Local IP">Local IP</option>`);
            
            $('.freebie-options').show();
            $('.select-profile-copy').hide();
            $('#endless').hide();
            $('.endless-text').hide();
            $('#smile').hide();
            $('.smile-text').hide();

            $('#attempts-delay').val('150');
        }

        let proxyGroups = document.nova_proxys;
        var Proxy_result = Object.keys(proxyGroups).map(function (index) {
            return [Number(index), proxyGroups[index]]
        });
        Proxy_result.forEach(function (proxy) {
            // console.log(proxy[1])
            $('select#proxy-group').append(`<option data-name="${proxy[1].name}" value="${proxy[1].id}">${proxy[1].name}</option>`)
        })
        var Profile_result = Object.keys(document.novaprofiles).map(function (index) {
            return [Number(index), document.novaprofiles[index]]
        });
        Profile_result.forEach(function (profile, index) {
            // console.log(profile[1].module)
            let selected = "";
            if (index == 0) {
                selected = "selected";
            } else {
                selected = "";
            }
            if (profile[1].module.toLowerCase() === valueSelected
            || (valueSelected.toLowerCase() === 'freebie' && profile[1].module.toLowerCase() === 'amazon')) {
                $('select#account-profile').append(`<option ${selected} value="${profile[1].id}">${profile[1].email}</option>`)
            }
        })
        var Profile_result_inuse = [];
        for (var task of document.novatasks) {
            if (task.site.toLowerCase() == valueSelected && !Profile_result_inuse.includes(task.billing_profile.id)) {
                Profile_result_inuse.push(task.billing_profile.id);
                $('select#account-profile-copy').append(`<option value="${task.billing_profile.id}">${task.billing_profile.email}</option>`)
            }
        };
        $('#account-profile').prop('selectedIndex', 0); //select first one automatically
        document.querySelectorAll('.item-row').forEach(function (f) {
            $(f).prop('checked', false);
            $(f).hide();
        })
        document.querySelectorAll(`.item-row[data-site='${valueSelected}']`).forEach(function (g) {
            $(g).show();
        })
    });

    $('#new-tasks-submit').click(function (e) {
        $('#new-tasks-submit').hide()
        let unchecked_boxes = $("input.checkbox:checkbox:not(:checked)");
        let unchecked_array = jQuery.makeArray(unchecked_boxes);
        let unchedked_box_names = [];
        unchecked_array.forEach(function (box) {
            unchedked_box_names.push(box.id);
        });
        // $('#new-tasks-submit').fadeOut(150);
        let task;
        if ($('#is-new-task').val() == "false") {

            console.log('Saving edited task:')
            task = tasker.getModalValues(false);

            if(task.site == 'freebie'){
                let newSku = task.freebie.min_discount + '-' + (task.freebie.max_price + "").replace(/\./, "_");
                if(task.sku != newSku){
                    let countOfOldSkuTasks = $(`#${task.sku} > div.sku-left > div.sku-stats > div.sku-tasks > h4`).text();
                    if(countOfOldSkuTasks == 1){
                        $(`#${task.sku}`).remove()
                    }else{
                        $(`#${task.sku} > div.sku-left > div.sku-stats > div.sku-tasks > h4`).text(parseInt(countOfOldSkuTasks) - 1);
                    }
                    task.sku = newSku;
                    addTask(task, false);
                    if(!$('#view-by-setting').prop('checked')){
                        $(`#row-${task.id}`).remove();    
                        if($("#task-list").children().length == 0){
                            $('#SiteTable[data-module="freebie"]').click();
                        }                    
                    }
                    if(profilesList.includes(task.billing_profile.id)){
                        $(`#${"freebie-" + task.billing_profile.id} > div.sku-left > div > div.sku-tasks > h4`).text(Number($(`#${"freebie-" + task.billing_profile.id} > div.sku-left > div > div.sku-tasks > h4`).text()) - 1);
                    }
                }
            }

            index = findTask(task.id);
            document.novatasks[index] = new NovaTask(task, tasker);
            tasker.updateTaskRow(task);
            thisTasker.hideModal();
            let location = tasker.findNovaTask(task.id);
            saveTaskDB(task);
            document.novatasks[location].stop(true);
            $('#tasks-modal').removeData("task-edit");
        } else if ($('#is-new-task').val() == "true") {
            try {
                task = tasker.getModalValues(true);
                let selectedSkus = [];
                if(task.site.toLowerCase() == 'walmart' || task.site.includes('mazon')) {
                    let itemNames = [];
                    let itemSkus = [];
                    let watchPrices = [];
                    $('.item-link').each(function () {
                        itemNames.push($(this)[0].textContent);
                    })
                    $('input[name="sku"]').each(function () {
                        itemSkus.push($(this))
                    })
                    $('.watch_price').each(function () {
                        watchPrices.push($(this)[0].textContent);
                    })
                
                    let selectedItems = document.querySelectorAll('.sku-checkbox:checked');
                    for (let i = 0; i < selectedItems.length; i++) {
                        let item = selectedItems[i];
                        let id = item.dataset.id;
                        let sku = document.productSkus[id];
                        selectedSkus.push(sku);
    
                    }
                }
                // console.log(itemNames + " " + itemSkus + " " + watchPrices);
                //first get number of selected profiles
                let profileOptions = document.getElementById("account-profile").children;
                let selectedProfiles = [];
                for (let i = 0; i < profileOptions.length; i++) {
                    let item = profileOptions[i];
                    if (item.selected) {
                        selectedProfiles.push({
                            email: item.text,
                            id: item.value
                        })
                    }
                }
                // get current index;
                // Return an array of the selected option values
                for (let i = 0; i < selectedProfiles.length; i++) {
                    let thisTask = {
                        ...task
                    };
                    console.log('profile ' + i);
                    thisTask.billing = {
                        id: selectedProfiles[i].id,
                        email: selectedProfiles[i].email
                    }
                    thisTask.billing_profile.id = selectedProfiles[i].id;
                    thisTask.billing_profile.email = selectedProfiles[i].email;
                    var currProfiles = [];
                    $("select#account-profile-copy option").toArray().forEach(function (x) {
                        currProfiles.push(x.value);
                    })
                    if (!currProfiles.includes(thisTask.billing_profile.id)) {
                        $('select#account-profile-copy').append(`<option value="${thisTask.billing_profile.id}">${thisTask.billing_profile.email}</option>`)
                    }
                    let siteLower = thisTask.site.toLowerCase();
                    if(siteLower == 'walmart' || siteLower.includes('amazon')) {
                        (async function () {
                            for (let b = 0; b < selectedSkus.length; b++) {
                                thisTask.sku = selectedSkus[b].sku;
                                thisTask.product_description = selectedSkus[b].product_description;
                                thisTask.watch_price = selectedSkus[b].watch_price;
                                await addTask(thisTask, true, unchedked_box_names);
                                if ($(`.SiteTable[data-module="${siteLower}"]`).is(":hidden")) {
                                    $(`.SiteTable[data-module="${siteLower}"]`).removeClass('hidden');
                                    $(`.SiteTable[data-module="${siteLower}"]`).click();
                                }
                                $(`.SiteTable[data-module="${siteLower}"] > div.site-stats > div.site-tasks > h4`).text(Number($(`.SiteTable[data-module="${siteLower}"] > div.site-stats > div.site-tasks > h4`).text()) + 1);
                            }
                        })();
                    }else if(siteLower == 'freebie'){
                        thisTask.sku = thisTask.freebie.min_discount + "-" + (thisTask.freebie.max_price + "").replace(/\./, "_");
                        addTask(thisTask, true, unchedked_box_names);
                        if ($(`.SiteTable[data-module="${siteLower}"]`).is(":hidden")) {
                            $(`.SiteTable[data-module="${siteLower}"]`).removeClass('hidden');
                            $(`.SiteTable[data-module="${siteLower}"]`).click();
                        }
                        $(`.SiteTable[data-module="${siteLower}"] > div.site-stats > div.site-tasks > h4`).text(Number($(`.SiteTable[data-module="${siteLower}"] > div.site-stats > div.site-tasks > h4`).text()) + 1);
                    }



                }
            } catch (err) {
                console.log(err)
            }
            //thisTaskerhideModal();
        } else if ($('#is-new-task').val() == "all") {
            try {
                var profileToCheck = "none"
                var skusVisible = []
                if ($("#new-task-form > h3").text() == 'Edit All Tasks') {
                    console.log("Editing All tasks")
                    let skuVisible = false
                    if ($('#view-by-setting').prop('checked') == false) {
                        let visibleSkuBoxes = []

                        if (currentSite.indexOf('+') !== -1) {
                            skuVisible = true
                            current_sku = {
                                id: ""
                            }
                            siteSplit = currentSite.split('+')
                            foundSite = siteSplit[0]
                            current_sku.id = siteSplit[1]
                            visibleSkuBoxes = [current_sku]
                            console.log(visibleSkuBoxes)

                        } else {
                            foundSite = currentSite
                            visibleSkuBoxes = Array.from(document.querySelectorAll(`.sku-container[data-module="${currentSite}"]`)).filter(s =>
                                window.getComputedStyle(s).getPropertyValue('display') != 'none'
                            );
                        }


                        visibleSkuBoxes.forEach(skuFound => {
                            skusVisible.push(skuFound.id)

                        })
                        console.log('Visible skus')
                        console.log(skusVisible.length)
                    } else {
                        skusVisible = []
                        profileToCheck = $("#tasks-container-info > div.profile-info > h1").text()
                        console.log("Editing all Tasks for: " + profileToCheck)
                    }

                }
                console.log('Saving edited task:')
                data = {}
                if ($('select[name="account-select"] option:selected').val() !== 'null') {
                    data.billing_profile = {
                        id: document.novaprofiles[$('select[name="account-select"] option:selected').val()].id,
                        email: document.novaprofiles[$('select[name="account-select"] option:selected').val()].email
                    }
                }
                if ($('select[name="proxy-select"] option:selected').val() !== 'null') {
                    data.proxy_list = {
                        id: $('select[name="proxy-select"] option:selected').val(),
                        name: $('select[name="proxy-select"] option:selected').attr("data-name")
                    }
                }
                if ($('#max-cart-attempts').val() !== '') {
                    data.max_cart_attempts = $('#max-cart-attempts').val();
                }
                if ($('#max-checkout-attempts').val() !== '') {
                    data.max_checkout_attempts = $('#max-checkout-attempts').val();
                }
                if ($('#attempts-delay').val() !== '') {
                    data.attempts_delay = $('#attempts-delay').val();
                }
                if ($('#offer-id').val() !== '') {
                    data.offerID = $('#offer-id').val();
                }
                if ($('#endless')[0].checked !== false) {
                    data.endless = true;
                }
                if ($('#smile')[0].checked !== false) {
                    data.smile = true;
                }
                console.log(getFormattedTime())
                var Tasks_result = Object.keys(document.novatasks).map(function (id) {
                    return [Number(id), document.novatasks[id]];
                    // save each entry in database:
                });
                console.log(skusVisible)
                Tasks_result.forEach(function (eachtask) {
                    if ($(`#row-${eachtask[1].id}`).is(':visible') || ($("#new-task-form > h3").text() == 'Edit All Tasks' && (skusVisible.includes(eachtask[1].sku) || eachtask[1].billing_profile.email == profileToCheck))) {
                        try {
                            if ($('select[name="account-select"] option:selected').val() !== 'null') {
                                $(`#row-${eachtask[1].id} .task-profile`).text(data.billing_profile.email);
                            }
                            if ($('select[name="proxy-select"] option:selected').val() !== 'null') {
                                $(`#row-${eachtask[1].id} .task-profile`).text(data.proxy_list.name);
                            }
                        } catch (err) {};
                        // checks if tasks was running and will restart it
                        if (eachtask[1].status == 'Running') {
                            eachtask[1].restart = true
                        } else {
                            eachtask[1].restart = false
                        }
                        $(`#stop-${eachtask[1].id}`).click();
                        setTimeout(async function () {
                            Object.keys(data).forEach(function (k) {
                                eachtask[1][k] = data[k];
                            });
                            let builtTask = {
                                sku: eachtask[1].sku,
                                mode: eachtask[1].mode,
                                index: eachtask[1].index,
                                id: eachtask[1].id,
                                sku_verified: eachtask[1].sku_verified,
                                attempts_delay: eachtask[1].attempts_delay,
                                billing_profile: eachtask[1].billing_profile,
                                current_price: eachtask[1].current_price,
                                endless: eachtask[1].endless,
                                item_quantity: eachtask[1].item_quantity,
                                max_cart_attempts: eachtask[1].max_cart_attempts,
                                max_checkout_attempts: eachtask[1].max_checkout_attempts,
                                max_delay: eachtask[1].max_delay,
                                min_delay: eachtask[1].min_delay,
                                offerID: eachtask[1].offerID,
                                photo: eachtask[1].photo,
                                product_description: eachtask[1].product_description,
                                proxy_list: eachtask[1].proxy_list,
                                site: eachtask[1].site,
                                smile: eachtask[1].smile,
                                threads: eachtask[1].threads,
                                watch_price: eachtask[1].watch_price,
                                freebie: eachtask[1].freebie,
                            }
                            tasker.updateTaskRow(eachtask[1]);

                            await saveTaskDB(builtTask);
                            if (eachtask[1].restart == true) {
                                $(`#start-${eachtask[1].id}`).click();
                            }
                        }, 0)
                    }
                });
                thisTasker.hideModal();
            } catch (err) {
                console.log(err)
            }
        }
        setTimeout(function () {
            $('#new-tasks-submit').show()
        }, 0)
        thisTasker.hideModal();
    })
    $('#tasks-modal .modal-close').click(function (e) {
        thisTasker.hideModal();
        if (typeof $('#tasks-modal').attr("task-edit") !== 'undefined') {
            let taskId = $('#tasks-modal').attr("task-edit");
            let index = tasker.findNovaTask(taskId);
            document.novatasks[index].stop(true);
            $('#tasks-modal').removeData("task-edit");
        }
        // (async function(){
        //     thisTasker.save();
        // })();
    });
    $('#refresh-task-list').click(function (e) {
        $(task_DOM_items).fadeOut();
        $(task_DOM_items).empty();
        thisTasker.getTasks();
        $(task_DOM_items).fadeIn();
    })
    $("#new-task-form").submit(function (e) {
        e.preventDefault();
    });
    $('#refresh-items').on('click', function () {
        // console.log('Refreshing item list');
        refreshList();
    })

    $('.close-modal').click(function (e) {
        thisTasker.hideModal();
        if (typeof $('#tasks-modal').attr("task-edit") !== 'undefined') {
            let taskId = $('#tasks-modal').attr("task-edit");
            let index = tasker.findNovaTask(taskId);
            document.novatasks[index].stop(true);
            $('#tasks-modal').removeData("task-edit");
        }
    });

    ipcRenderer.on('response-from-invoke', function (e, skuresponse) {
        // console.log(skuresponse)
        if (skuresponse.title.includes("Page Not Found")) {
            $('#product-image-container').removeClass('fadeIn');
            let message = {
                title: "SKU is Faulty",
                body: "Nova thinks that the sku you provided did not correspond to an item in amazon, or the item has been removed. Please double check and try again."
            }
            ipcRenderer.invoke('nova-message', JSON.stringify(message));
        } else {
            $('#product-description').val(skuresponse.itemname)
            $('#product-image-container').css('background', `url(${ skuresponse.imagePath })`)
            $('#product-image-container').addClass('fadeIn');
            checkFormValues();
        }
    });
    // form validation
    $('#new-task-form').keyup(function (e) {
        checkFormValues();
    })
    $('#account-profile').change(function (e) {
        checkFormValues();
    })
    $('#task-mode').change(function (e) {
        checkFormValues();
    })
    $('#proxy-group').change(function (e) {
        checkFormValues();
    })

    $('#start_all').click(async function (e) {
        $('#stop_all').css('color', 'white')
        $('#start_all').css('color', '#4effac');

        const taskLength = document.novatasks.length
        const perfTimer = performance.now();
        let settings = null;
        // console.log(settings);
        //console.log("Tasklength:" + taskLength)
        if (taskLength > 0) {

            // if the user is on the sku view start all this way
            if ($('#view-by-setting').prop('checked') == false) {
                let visibleSkuBoxes = []
                let skuVisible = false
                if (currentSite.indexOf('+') !== -1) {
                    skuVisible = true
                    current_sku = {
                        id: ""
                    }
                    siteSplit = currentSite.split('+')
                    foundSite = siteSplit[0]
                    current_sku.id = siteSplit[1]
                    visibleSkuBoxes = [current_sku]
                    console.log(visibleSkuBoxes)

                } else {
                    foundSite = currentSite
                    visibleSkuBoxes = Array.from(document.querySelectorAll(`.sku-container[data-module="${currentSite}"]`)).filter(s =>
                        window.getComputedStyle(s).getPropertyValue('display') != 'none'
                    );
                }

                let skusVisible = []
                visibleSkuBoxes.forEach(skuFound => {
                    skusVisible.push(skuFound.id)
                    $(`#${skuFound.id} > div.sku-left > div > div.sku-tasks > h4`).css('color', '#6eeeff');
                    $(`#start-${skuFound.id}`).addClass('pressed-square-button');
                    $(`#stop-${skuFound.id}`).removeClass('pressed-square-button');

                })
                var visibleElements = Array.from(document.querySelectorAll('*[id^="row-"]')).filter(s =>
                    window.getComputedStyle(s).getPropertyValue('display') != 'none'
                );
                console.log('Visible skus')
                console.log(skusVisible.length)

                if ($('#task-search').val() == '' && skuVisible == false) {
                    console.log('all tasks are visible')
                    document.novatasks.forEach(function (task, i) {
                        if (foundSite.toLowerCase() === task.site.toLowerCase()) {
                            setTimeout(() => {
                                Promise.resolve().then(function () {
                                    task.start(true, false);
                                })
                            }, 0);
                        }
                    })
                } else {
                    console.log('all tasks are not visible')
                    if (currentSite.indexOf('+') !== -1) {
                        skusVisible.forEach(sku => thisTasker.startBySku(sku, true))
                    } else {
                        skusVisible.forEach(sku => thisTasker.startBySku(sku))
                    }
                }
            } else {
                let visibleProfileBoxes = []
                let profileVisible = false
                if (currentSite.indexOf('+') !== -1) {
                    profileVisible = true
                    current_profile = {
                        id: ""
                    }
                    siteSplit = currentSite.split('+')
                    let foundSite = siteSplit[0]
                    current_profile.id = siteSplit[1]
                    if ($('#task-search').val() == '') {
                        $(`#start-${current_profile.id}`).addClass('pressed-square-button');
                        $(`#stop-${current_profile.id}`).removeClass('pressed-square-button');
                        console.log('No search within profile used')
                        thisTasker.startByProfile(foundSite, current_profile.id, true)

                    } else {
                        console.log('all tasks are not visible')

                        let taskids = []

                        visibleElements.forEach(function (element, p) {
                            let id = element.id.split("row-")[1];
                            taskids.push(id)
                        })


                        for (let d = 0; d < document.novatasks.length; d++) {
                            if (taskids.includes(document.novatasks[d].id)) {
                                console.log('Task to delete id ' + document.novatasks[d].id)
                                document.novatasks[d].start(true, true)

                            } else {
                                console.log('Profile wasnt started')
                            }
                        }

                    }

                } else {
                    foundSite = currentSite
                    visibleProfileBoxes = Array.from(document.querySelectorAll(`.profile-task-container[data-module="${currentSite}"]`)).filter(s =>
                        window.getComputedStyle(s).getPropertyValue('display') != 'none'
                    );
                }

                let profilesVisible = []
                visibleProfileBoxes.forEach(profileFound => {
                    profileid = profileFound.id.split('-')[1]
                    console.log('Found Profile ID' + profileid)
                    profilesVisible.push(profileid)
                    $(`#${profileFound.id} > div.sku-left > div > div.sku-tasks > h4`).css('color', '#6eeeff');
                    $(`#start-${profileFound.id}`).addClass('pressed-square-button');
                    $(`#stop-${profileFound.id}`).removeClass('pressed-square-button');

                })
                console.log('Visible skus')
                console.log(profilesVisible.length)

                if ($('#task-search').val() == '' && profileVisible == false) {
                    console.log('all tasks are visible')
                    document.novatasks.forEach(function (task, i) {
                        if (foundSite.toLowerCase() === task.site.toLowerCase()) {
                            setTimeout(() => {
                                Promise.resolve().then(function () {
                                    task.start(true, false);
                                })
                            }, 0);
                        }
                    })
                } else {
                    console.log('all tasks are not visible')
                    if (currentSite.indexOf('+') !== -1) {
                        profilesVisible.forEach(profileid => thisTasker.startByProfile(site, profileid))
                    } else {
                        profilesVisible.forEach(profileid => thisTasker.startByProfile(site, profileid))
                    }
                }
            }
            var visibleElements = Array.from(document.querySelectorAll('*[id^="row-"]')).filter(s =>
                window.getComputedStyle(s).getPropertyValue('display') != 'none'
            );
            visibleElements.forEach(function (element, p) {
                let id = element.id.split("row-")[1];
                index = thisTasker.findNovaTask(id);
                document.novatasks[index].start(true);
            })
            await timer(1000)
            let chunkSize = 200
            let chunkQueue = []
            var currnetSiteQueue = "Amazon"
            for (let taskChunk = 0; taskChunk < taskQueue.length; taskChunk++) {
                if (taskChunk == chunkSize) {
                    chunkQueue.push(taskQueue[taskChunk])
                    tasklist = JSON.stringify(chunkQueue)
                    ipcRenderer.invoke('start-all', tasklist);
                    chunkSize = chunkSize + 200
                    chunkQueue = []
                    await timer(300)
                } else {
                    currnetSiteQueue = taskQueue[taskChunk].site
                    chunkQueue.push(taskQueue[taskChunk])
                }

            }
            console.log("Task queue finished")
            try {
                tasklist = JSON.stringify(chunkQueue)
                ipcRenderer.invoke('start-all', tasklist, currnetSiteQueue);
            } catch (error) {

            }
            taskQueue = []

            try {
                ipcRenderer.invoke('started-all');
            } catch (error) {

            }
            $('#start_all').css('color', 'white');

        } else {
            ipcRenderer.invoke('error-login', 'there are no tasks to start...');
        }
    
        $('#start_all').css('color', 'white');
    });
    $('#stop_all').click(async function (e) {
       
        $('#start_all').css('color', 'white');
        $('#stop_all').css('color', '#ff8585')

        const perf = performance.now();
        const taskLength = document.novatasks.length
        if (taskLength > 0) {
            if ($('#view-by-setting').prop('checked') == false) {
                let visibleSkuBoxes = []
                let skuVisible = false
                if (currentSite.indexOf('+') !== -1) {
                    skuVisible = true
                    current_sku = {
                        id: ""
                    }
                    siteSplit = currentSite.split('+')
                    foundSite = siteSplit[0]
                    current_sku.id = siteSplit[1]
                    visibleSkuBoxes = [current_sku]
                    console.log(visibleSkuBoxes)

                } else {
                    foundSite = currentSite
                    visibleSkuBoxes = Array.from(document.querySelectorAll(`.sku-container[data-module="${currentSite}"]`)).filter(s =>
                        window.getComputedStyle(s).getPropertyValue('display') != 'none'
                    );
                }

                let skusVisible = []
                // visibleSkuBoxes.forEach(skuFound => {
                //     skusVisible.push(skuFound.id)
                //     $(`#${skuFound.id} > div.sku-left > div > div.sku-tasks > h4`).css('color', '#6eeeff');
                //     $(`#start-${skuFound.id}`).addClass('pressed-square-button');
                //     $(`#stop-${skuFound.id}`).removeClass('pressed-square-button');

                // })
                // console.log('Visible skus')
                // console.log(skusVisible.length)

                visibleSkuBoxes.forEach(skuFound => {
                    skusVisible.push(skuFound.id)
                    $(`#${skuFound.id} > div.sku-left > div > div.sku-tasks > h4`).css('color', '#ff8585');
                    $(`#start-${skuFound.id}`).removeClass('pressed-square-button');
                    $(`#stop-${skuFound.id}`).addClass('pressed-square-button');
                })
                console.log('Visible skus')
                console.log(skusVisible.length)

                if ($('#task-search').val() == '' && skuVisible == false) {
                    console.log('all tasks are visible')
                    document.novatasks.forEach(function (task, t) {
                        if (currentSite.toLowerCase() === task.site.toLowerCase()) {
                            setTimeout(() => {
                                Promise.resolve().then(function () {
                                    task.stop();
                                })
                            }, 0);
                        }
                    })
                } else {
                    console.log('all tasks are not visible')
                    skusVisible.forEach(sku => thisTasker.stopBySku(sku))

                }
            } else {
                let visibleProfileBoxes = []
                let profileVisible = false
                if (currentSite.indexOf('+') !== -1) {
                    profileVisible = true
                    current_profile = {
                        id: ""
                    }
                    siteSplit = currentSite.split('+')
                    let foundSite = siteSplit[0]
                    current_profile.id = siteSplit[1]
                    let visibleElements = Array.from(document.querySelectorAll('*[id^="row-"]')).filter(s =>
                        window.getComputedStyle(s).getPropertyValue('display') != 'none'
                    );
                    if ($('#task-search').val() == '') {
                        $(`#start-${current_profile.id}`).removeClass('pressed-square-button');
                        $(`#stop-${current_profile.id}`).addClass('pressed-square-button');
                        console.log('No search within profile used')
                        thisTasker.stopByProfile(foundSite, current_profile.id)

                    } else {
                        console.log('all tasks are not visible')

                        let taskids = []

                        visibleElements.forEach(function (element, p) {
                            let id = element.id.split("row-")[1];
                            taskids.push(id)
                        })


                        for (let d = 0; d < document.novatasks.length; d++) {
                            if (taskids.includes(document.novatasks[d].id)) {
                                console.log('Task to delete id ' + document.novatasks[d].id)
                                document.novatasks[d].stop()

                            } else {
                                console.log('Profile wasnt stopped')
                            }
                        }

                    }
                } else {
                    foundSite = currentSite
                    visibleProfileBoxes = Array.from(document.querySelectorAll(`.profile-task-container[data-module="${currentSite}"]`)).filter(s =>
                        window.getComputedStyle(s).getPropertyValue('display') != 'none'
                    );
                }

                let profilesVisible = []
                visibleProfileBoxes.forEach(profileFound => {
                    profileid = profileFound.id.split('-')[1]
                    console.log('Found Profile ID' + profileid)
                    profilesVisible.push(profileid)
                    $(`#${profileFound.id} > div.sku-left > div > div.sku-tasks > h4`).css('color', '#ff8585');
                    $(`#start-${profileFound.id}`).removeClass('pressed-square-button');
                    $(`#stop-${profileFound.id}`).addClass('pressed-square-button');

                })
                console.log('Visible Profiles')
                console.log(profilesVisible.length)

                if ($('#task-search').val() == '' && profileVisible == false) {
                    console.log('all tasks are visible')
                    document.novatasks.forEach(function (task, i) {
                        if (foundSite.toLowerCase() === task.site.toLowerCase()) {
                            setTimeout(() => {
                                Promise.resolve().then(function () {
                                    task.stop();
                                })
                            }, 0);
                        }
                    })
                } else {
                    console.log('all tasks are not visible')
                    if (currentSite.indexOf('+') !== -1) {
                        profilesVisible.forEach(profileid => thisTasker.stopByProfile(site, profileid))
                    } else {
                        profilesVisible.forEach(profileid => thisTasker.stopByProfile(site, profileid))
                    }
                }






            }
        } else {
            ipcRenderer.invoke('error-login', 'there are no tasks to start...');
        }
        await timer(2000)
        
        $('#stop_all').css('color', 'white')
    });

    $('#edit_all').click(function (e) {
        if (document.novatasks.length > 0) {
            thisTasker.showModal('all');
        } else {
            ipcRenderer.invoke('error-login', 'there are no tasks to edit... lol');
        }
    });

    $('#delete_all').click(function (e) {
        const taskLength = document.novatasks.length
        // console.log(document.novatasks)
        // const perf = performance.now();
        if (taskLength > 0) {
            let question = {
                title: `Are you sure you want to delete your all of your tasks?`,
                message: "This will remove all your tasks, do you accept?",
            }
            ipcRenderer.invoke('nova-choice', JSON.stringify(question)).then(
                function (results) {
                    // let perfTimer=performance.now();


                    if (results === true) {
                        if ($('#view-by-setting').prop('checked') == false) {
                            let visibleSkuBoxes = []
                            let skuVisible = false
                            if (currentSite.indexOf('+') !== -1) {
                                skuVisible = true
                                current_sku = {
                                    id: ""
                                }
                                siteSplit = currentSite.split('+')
                                foundSite = siteSplit[0]
                                current_sku.id = siteSplit[1]
                                visibleSkuBoxes = [current_sku]
                                console.log(visibleSkuBoxes)

                            } else {
                                foundSite = currentSite
                                visibleSkuBoxes = Array.from(document.querySelectorAll(`.sku-container[data-module="${currentSite}"]`)).filter(s =>
                                    window.getComputedStyle(s).getPropertyValue('display') != 'none'
                                );
                            }

                            let skusVisible = []
                            // visibleSkuBoxes.forEach(skuFound => {
                            //     skusVisible.push(skuFound.id)
                            //     $(`#${skuFound.id} > div.sku-left > div > div.sku-tasks > h4`).css('color', '#6eeeff');
                            //     $(`#start-${skuFound.id}`).addClass('pressed-square-button');
                            //     $(`#stop-${skuFound.id}`).removeClass('pressed-square-button');

                            // })
                            // console.log('Visible skus')
                            // console.log(skusVisible.length)
                            visibleSkuBoxes.forEach(skuFound => {
                                skusVisible.push(skuFound.id)
                                $(`#${skuFound.id} > div.sku-left > div > div.sku-tasks > h4`).css('color', 'white');
                                $(`#start-${skuFound.id}`).removeClass('pressed-square-button');
                                $(`#stop-${skuFound.id}`).addClass('pressed-square-button');
                            })
                            console.log('Visible skus')
                            console.log(skusVisible.length)
                            // checks if all tasks form DB can be insta deleted since there's only 1 site
                            if ($('#task-search').val() == '' && skuVisible == false) {
                                otherSitesInUse = false
                                document.novatasks.forEach(task => {
                                    if (task.site.toLowerCase() !== currentSite) {
                                        otherSitesInUse = true
                                    }
                                })
                                if (otherSitesInUse == true) {
                                    skusVisible.forEach(sku => thisTasker.deleteBySku(sku))
                                } else {
                                    console.log('all tasks are visible');


                                    try {
                                        ipcRenderer.invoke('delete-all-tasks')
                                        skusVisible.forEach(sku => {
                                            $(`#${sku}`).remove()
                                        })
                                        $(`#${currentSite}SiteTable > div.site-stats > div.site-tasks > h4`).text(0)


                                    } catch (error) {
                                        console.log(error)
                                    }
                                    Promise.resolve().then(function () {
                                        deleteAllTasksDB();
                                        //thisTasker.clearTasks();
                                        document.novatasks = [];
                                    })

                                }

                            } else {
                                skusVisible.forEach(sku => {
                                    $(`#${sku}`).remove()
                                })
                                $(`#${currentSite}SiteTable > div.site-stats > div.site-tasks > h4`).text(0)
                                skusVisible.forEach(sku => thisTasker.deleteBySku(sku))
                            }

                        } else {

                            otherSitesInUse = false
                            document.novatasks.forEach(task => {
                                if (task.site.toLowerCase() !== currentSite) {
                                    otherSitesInUse = true
                                }
                            })
                            let visibleProfileBoxes = []
                            let profileVisible = false
                            if (currentSite.indexOf('+') !== -1) {
                                profileVisible = true
                                current_profile = {
                                    id: ""
                                }
                                siteSplit = currentSite.split('+')
                                let foundSite = siteSplit[0]
                                current_profile.id = siteSplit[1]
                                let visibleElements = Array.from(document.querySelectorAll('*[id^="row-"]')).filter(s =>
                                    window.getComputedStyle(s).getPropertyValue('display') != 'none'
                                );
                                if ($('#task-search').val() == '') {
                                    console.log('No search within profile used')
                                    thisTasker.deleteByProfile(foundSite, current_profile.id)

                                } else {
                                    console.log('all tasks are not visible')

                                    let taskids = []

                                    visibleElements.forEach(function (element, p) {
                                        let id = element.id.split("row-")[1];
                                        taskids.push(id)
                                    })
                                    for (let d = 0; d < document.novatasks.length; d++) {
                                        if (taskids.includes(x.id)) {
                                            console.log('Task to delete id ' + document.novatasks[d].id)
                                            document.novatasks[d].delete()
                                            d--;
                                        }
                                    }
                                }


                            } else {
                                foundSite = currentSite.split('+')[0]
                                console.log(currentSite)
                                visibleProfileBoxes = Array.from(document.querySelectorAll(`.profile-task-container[data-module="${currentSite}"]`)).filter(s =>
                                    window.getComputedStyle(s).getPropertyValue('display') != 'none'
                                );

                                let profilesVisible = []
                                if (otherSitesInUse == true) {


                                    visibleProfileBoxes.forEach(profileFound => {
                                        profileid = profileFound.id.split('-')[1]
                                        console.log('Found Profile ID' + profileid)
                                        profilesVisible.push(profileid)
                                        $(`#${profileFound.id}`).remove()
                                    })
                                    $(`#${currentSite}SiteTable > div.site-stats > div.site-tasks > h4`).text(0)
                                    console.log('Visible profiles')
                                    console.log(profilesVisible.length)

                                    if ($('#task-search').val() == '' && profileVisible == false) {
                                        console.log('all tasks are visible')

                                    } else {
                                        console.log('all tasks are not visible')
                                    }

                                    profilesVisible.forEach(profileid => thisTasker.deleteByProfile(foundSite, profileid))

                                } else {
                                    console.log('all tasks are visible');
                                    console.log("Deleting by profile")

                                    try {
                                        ipcRenderer.invoke('delete-all-tasks')

                                        profilesToDelete = Array.from(document.querySelectorAll(".profile-task-container"))
                                        profilesToDelete.forEach(function (prof) {
                                            $(`#${prof.id}`).remove()
                                        })
                                        console.log("removing from sku view too")
                                        tasksToDelete = Array.from(document.querySelectorAll(".sku-container"))
                                        tasksToDelete.forEach(sku => {
                                            $(`#${sku.id}`).remove()
                                        })
                                    } catch (error) {
                                        console.log(error)
                                    }
                                    Promise.resolve().then(function () {
                                        deleteAllTasksDB();
                                        //thisTasker.clearTasks();
                                        document.novatasks = [];


                                    })

                                }


                            }

                        }

                        thisTasker.resyncUI()
                    }
                })

        } else {
            ipcRenderer.invoke('error-login', 'there are no tasks to delete...');
        }

    });

    $("#task-search").on("keyup", function () {
        if (currentSite.indexOf('+') !== -1) {
            (async function (i) {
                var value = $(i).val().toLowerCase();
                $("#task-list>tr").filter(function () {
                    $(this).toggle($(this).text().toLowerCase().indexOf(value) > -1)
                });
            })(this)
        } else if ($('#view-by-setting').prop("checked")) {

            (async function (i) {
                var value = $(i).val().toLowerCase();

                $(`.profileSummary[data-module="${currentSite}"]>div`).filter(function () {
                    $(this).toggle($(this).text().toLowerCase().indexOf(value) > -1)
                });
            })(this)

        } else {
            (async function (i) {
                var value = $(i).val().toLowerCase();

                $(`.skuSummary[data-module="${currentSite}"]>div`).filter(function () {
                    $(this).toggle($(this).text().toLowerCase().indexOf(value) > -1)
                });
            })(this)
        }
    });

    $('input.checkbox').click(function (e) {
        $(`#dataTable thead tr th:nth-child(${ e.target.value })`).toggle();
        $(`#dataTable tbody tr td:nth-child(${ e.target.value })`).toggle();
    });

    $('#select-all').click(function (e) {
        if ($('#select-all').val() === 'true') {
            tempVal = false;
        } else {
            tempVal = true;
        }
        $('#select-all').val(tempVal)
        $('input[name="sku"]').each(function () {
            if ($(this).is(':visible')) {
                if (!$(this)[0].checked) {
                    $(`.item-row[sku="${$(this).val()}"]`).css({
                        "background-color": "#222222"
                    });
                } else {
                    $(`.item-row[sku="${$(this).val()}"]`).css({
                        "background-color": ""
                    });

                }
                $(this).prop('checked', !$(this)[0].checked);
            }
        });
    });
    $("#item-list-search").on("keyup", function () {
        var value = $(this).val().toLowerCase();
        var site = $('select[name="module-selection"] option:selected').val().toLowerCase();
        $(`.item-row[data-site="${site}"]`).filter(function () {
            $(this).toggle($(this).text().toLowerCase().indexOf(value) > -1)
        });
        let results = $("#item-list>tr").filter(function () {
            return $(this).css("display") != "none"
        });
    });
    $('#min-discount').on('keyup', function () {
        //max 100
        if ($(this).val() > 100) {
            $(this).val(100)
        }

        //min 50 sortof
        if ($(this).val() < 50 && $(this).val() > 10 || $(this).val() < 4) {
            $(this).val(50)
        }
    });
}

// edit this in order to validate form values:
function checkFormValues() {
    let current_mode = $('select[name="mode-select"] option:selected').val()
    if (current_mode == 'Cloud') {
        $("#item-name-wrapper").hide();
        $(".normal-group").hide()
        $(".cloud-group").show();
    } else {
        $("#item-name-wrapper").show();
        $(".normal-group").show()
        $(".cloud-group").hide();
    }

    let finished = false;
    if (
        //$('#article-sku').val() != "" &&
        $('select[name="mode-select"] option:selected').val() != "" &&
        $('select[name="module-selection"] option:selected').val() != "" &&
        //$('#product-description').val() != "" &&
        $('select[name="account-select"] option:selected').val() != "" &&
        $('#watch-price').val() != "" &&
        $('#min-delay').val() != "" &&
        $('#max-delay').val() != "" &&
        ($('select[name="proxy-select"] option:selected').val() != null)
    ) {
        finished = true;
    }
    if ($('#item-quantity').val() == "") {
        $('#item-quantity').val(1)
    }
    if (finished) {
        $('#new-tasks-submit').prop("disabled", false);
    } else {
        $('#new-tasks-submit').prop("disabled", true);
    }
}
exports.updateTaskRow = function (task) {
    // console.log(task)
    let task_description = task.product_description.slice(0, 50);
    let watch_price;
    let proxy_list;
    watch_price = task.watch_price;
    proxy_list = task.proxy_list.name
    $(`#row-${ task.id } .task-id`).text(task.id);
    $(`#row-${ task.id } .task-site`).text(task.site);
    $(`#row-${ task.id } .task-desc`).text(task_description);
    $(`#row-${ task.id } .task-sku`).text(task.sku);
    $(`#row-${ task.id } .task-profile`).text(task.billing_profile.email);
    $(`#row-${ task.id } .task-proxy`).text(proxy_list);
    $(`#row-${ task.id } .task-mode`).text(task.mode);
    $(`#row-${ task.id } .watch-price`).text(watch_price);
}

exports.resyncUI = async function () {
    await timer(3000)
    console.log("Re-syncing UI")
    var amazon = {
        site: "amazon",
        total: 0,
        carted: 0,
        success: 0,
    }
    var amazonuk = {
        site: "amazonuk",
        total: 0,
        carted: 0,
        success: 0,
    }
    var amazonit = {
        site: "amazonit",
        total: 0,
        carted: 0,
        success: 0,
    }
    var amazonca = {
        site: "amazonca",
        total: 0,
        carted: 0,
        success: 0,
    }
    var amazonjp = {
        site: "amazonjp",
        total: 0,
        carted: 0,
        success: 0,
    }
    var walmart = {
        site: "walmart",
        total: 0,
        carted: 0,
        success: 0,
    }
    var freebie = {
        site: "freebie",
        total: 0,
        carted: 0,
        success: 0,
    }
    try {
        document.novatasks.forEach(function (task) {
            switch (task.site.toLowerCase()) {
                case "amazon":
                    amazon.total++
                    if (task.status == "Carted") {
                        amazon.carted++
                    } else if (task.status == "Success") {
                        amazon.success++
                    }
                    break;
                case "amazonuk":
                    amazonuk.total++
                    if (task.status == "Carted") {
                        amazonuk.carted++
                    } else if (task.status == "Success") {
                        amazonuk.success++
                    }
                    break;
                case "amazonjp":
                    amazonjp.total++
                    if (task.status == "Carted") {
                        amazonjp.carted++
                    } else if (task.status == "Success") {
                        amazonjp.success++
                    }
                    break;
                case "amazonit":
                    amazonit.total++
                    if (task.status == "Carted") {
                        amazonit.carted++
                    } else if (task.status == "Success") {
                        amazonit.success++
                    }
                    break;
                case "amazonca":
                    amazonca.total++
                    if (task.status == "Carted") {
                        amazonca.carted++
                    } else if (task.status == "Success") {
                        amazonca.success++
                    }
                    break;
                case "walmart":
                    walmart.total++
                    if (task.status == "Carted") {
                        walmart.carted++
                    } else if (task.status == "Success") {
                        walmart.success++
                    }
                    break;
                case "freebie":
                    freebie.total++
                    if (task.status == "Carted") {
                        freebie.carted++
                    } else if (task.status == "Success") {
                        freebie.success++
                    }
                    break;
            }
        })
    } catch (error) {
        console.log(error)
    }

    var sites = [amazon, amazonca, amazonit, amazonjp, amazonuk, walmart, freebie]
    sites.forEach(function (site) {
        console.log(site)
        document[site.site + "Tasks"].total = site.total;
        document[site.site + "Tasks"].carted = site.carted;
        document[site.site + "Tasks"].success = site.success;
        $(`#SiteTable[data-module="${site.site}"] div.site-tasks > h4`).text(site.total);
        $(`#SiteTable[data-module="${site.site}"] div.site-carts > h4`).text(site.carted);
        $(`#SiteTable[data-module="${site.site}"] div.site-checkouts > h4`).text(site.success);
        if (site.carted > 0) {
            $(`#SiteTable[data-module="${site.site}"] div.site-carts > h4`).css('color', '#ffbc59');
        }
        if (site.success > 0) {
            $(`#SiteTable[data-module="${site.site}"] div.site-checkouts > h4`).css('color', '#4effac');
        }
    })

}

exports.getModalValues = function (isNew) {
    let generator = thisTasker.getNewId;
    let index;
    if (isNew == true) {
        index = generator();
    } else {
        let idValue = $(`#existing-task-id`).val();
        let indexValue = idValue.split('N')[1];
        index = {
            tag: idValue,
            index: indexValue
        }
        // console.log(index)
    }
    let profile = document.novaprofiles[$('select[name="account-select"] option:selected').val()]
    return {
        sku: $('#article-sku').val(),
        mode: $('select[name="mode-select"] option:selected').val(),
        index: index.index,
        id: index.tag,
        photo: $('#product-image-container').css('background'),
        site: $('#sites-module').val(),
        product_description: $('#product-description').val(),
        billing_profile: {
            id: profile.id,
            email: profile.email
        },
        proxy_list: {
            id: $('select[name="proxy-select"] option:selected').val(),
            name: $('select[name="proxy-select"] option:selected').attr("data-name")
        },
        watch_price: $('#watch-price').val(),
        item_quantity: parseInt($('#item-quantity').val()),
        min_delay: $('#min-delay').val(),
        max_delay: $('#max-delay').val(),
        max_cart_attempts: $('#max-cart-attempts').val(),
        max_checkout_attempts: $('#max-checkout-attempts').val(),
        attempts_delay: $('#attempts-delay').val(),
        offerID: $('#offer-id').val(),
        smile: $('#smile')[0].checked,
        endless: $('#endless')[0].checked,
        threads: 1,
        freebie: {
            min_discount: parseInt($('#min-discount').val()),
            max_price: parseFloat($('#max-freebie-price').val()),
        }
    }
}

exports.EditBySku = function (sku) {
    console.log('Editing by sku ' + sku)
    for (let i = 0; i < document.novatasks.length; i++) {
        if (sku === document.novatasks[i].sku) {
            console.log("Editing by sku: " + sku)
        }
    }
}
exports.deleteBySku = function (sku) {
    console.log('Deleting by sku ' + sku)
    $(`#${sku}`).remove()
    for (let d = 0; d < document.novatasks.length; d++) {
        if (document.novatasks[d].sku == sku) {
            console.log('Task to delete id ' + document.novatasks[d].id)
            document.novatasks[d].delete()
            d--;
        }
    }
}
exports.stopBySku = function (sku) {
    $(`#start-${sku}`).removeClass('pressed-square-button');
    $(`#stop-${sku}`).addClass('pressed-square-button');
    console.log('Stopping by sku ' + sku)
    for (let i = 0; i < document.novatasks.length; i++) {
        if (sku === document.novatasks[i].sku) {
            document.novatasks[i].stop(false, true)
        }
    }
}
exports.startBySku = function (sku, isVisible) {
    console.log('Starting by sku ' + sku)
    $(`#start-${sku}`).addClass('pressed-square-button');
    $(`#stop-${sku}`).removeClass('pressed-square-button');
    if (!isVisible) {
        for (let i = 0; i < document.novatasks.length; i++) {
            if (sku === document.novatasks[i].sku) {
                document.novatasks[i].start(false, true)
            }
        }
    } else {
        // Checks if task is visible (used on task search screen)
        for (let i = 0; i < document.novatasks.length; i++) {
            if (sku === document.novatasks[i].sku) {
                if ($(`#row-${document.novatasks[i].id}`).is(":visible")) {
                    document.novatasks[i].start(false, true)
                }
            }
        }
    }

}

exports.deleteByProfile = function (site, profileid) {
    console.log('Deleting by profile ' + profileid)
    $(`#${site + '-' + profileid}`).remove()

    for (let d = 0; d < document.novatasks.length; d++) {
        if (profileid === document.novatasks[d].billing_profile.id) {
            console.log('Task to delete id ' + document.novatasks[d].id)
            document.novatasks[d].delete()
            d--;
        }
    }
}

exports.stopByProfile = function (site, profileid) {
    $(`#start-${site + '-' + profileid}`).removeClass('pressed-square-button');
    $(`#stop-${site + '-' + profileid}`).addClass('pressed-square-button');
    console.log('Stopping by sku ' + sku)
    for (let s = 0; s < document.novatasks.length; s++) {
        if (profileid === document.novatasks[s].billing_profile.id) {
            document.novatasks[s].stop(false, true)
        }
    }
}

exports.startByProfile = function (site, profileid, isVisible) {
    console.log('Starting by profile ' + profileid)
    $(`#start-${site + '-' + profileid}`).addClass('pressed-square-button');
    $(`#stop-${site + '-' + profileid}`).removeClass('pressed-square-button');
    if (!isVisible) {
        //console.log("!Visible")
        ipcRenderer.invoke("front-logger", `Starting all tasks for Profile ID: ${profileid}`, "good");

        for (let i = 0; i < document.novatasks.length; i++) {
            if (profileid === document.novatasks[i].billing_profile.id) {
                document.novatasks[i].start(false, true)
            }
        }
    } else {
        // Checks if task is visible (used on task search screen)
        // console.log("Is Visible")

        for (let i = 0; i < document.novatasks.length; i++) {
            if (profileid === document.novatasks[i].billing_profile.id) {
                if ($(`#row-${document.novatasks[i].id}`).is(":visible")) {
                    //console.log("Starting " + document.novatasks[i].id)
                    document.novatasks[i].start(true, true)
                }
            }
        }
    }
}

// creates the element and shows it afterwards
exports.instantiate =  function (callback) {
    return new Promise(async function (resolve, reject) {
    try {
        await getItemList()
    } catch (error) {
        console.log(error)
    }
    console.log('Loading Tasks to DOM')
    await loadTasksTable();
    console.log('Task Table Loaded')
    document.menuItems.push(thisTasker);
    $('.main.wrapper').append(thisTasker.contents);
    task_DOM_items = document.getElementById('task-list')
    thisTasker.CreateModal();
    thisTasker.addButtonFunctions();
    thisTasker.getTasks();
    $('#view-by-setting').click(() => {
        thisTasker.resyncUI()
        $(task_DOM_items).empty();
        if (currentSite.indexOf('+') !== -1) {
            $('#tasks > div.main-task-content-container > div.sku-tasks-content-container').hide()
            foundSite = currentSite.split('+')
            currentSite = foundSite[0]
            console.log('Setting viewed site to ' + currentSite)
        }
        if ($('#view-by-setting').prop('checked') == true) {
            $('.slider-photo-sku').fadeIn(1000)
            $('.slider-photo-profile').hide()
            $(`.profileSummary[data-module="${currentSite.toLowerCase()}"]`).show();
            $('.skuSummary').hide();
        } else {
            $('.slider-photo-sku').hide()
            $('.slider-photo-profile').fadeIn(1000)

            //hide profile summaries if not selected
            $('.profileSummary').hide();
            $(`.skuSummary[data-module="${currentSite.toLowerCase()}"]`).show();
        }
    $("#task-search").keyup();
})

    $('.SiteTable').click(function (e) {
        var clickedSite = $(this).attr('data-module');


        if (currentSite !== clickedSite) {
            $('.SiteTable').removeClass('active-SiteTable');
            $(`.SiteTable[data-module="${clickedSite}"]`).addClass('active-SiteTable');
            // $('.SiteTable[data-module="amazon"]').css('box-shadow', '0 0 10px rgba(255, 255, 255, 0.7');
            // $('.SiteTable[data-module="amazon"]').css('background', 'rgba(255, 255, 255, 0.15)');
            // $('.SiteTable[data-module="walmart"]').css('box-shadow', '1px 1px 15px rgb(1 1 1 / 20%)');
            // $('.SiteTable[data-module="walmart"]').css('background', '#ffffff15');
            if ($('#view-by-setting').prop('checked') == false) {

                if (currentSite.indexOf('+') !== -1) {
                    $('.sku-tasks-content-container').toggle()
                    $("#task-list").empty()
                    currentSite = clickedSite
                    $(`.skuSummary[data-module="${currentSite}"]`).toggle()
                } else {
                    currentSite = clickedSite

                    $('.skuSummary').hide()
                    $(`.skuSummary[data-module="${currentSite}"]`).show()
                }
            } else {
                currentSite = clickedSite
                $("#task-list").empty()
                $('.sku-tasks-content-container').hide()
                $('.profileSummary').hide()
                $(`.profileSummary[data-module="${currentSite}"]`).show()

            }
        }
        $("#task-search").keyup();
    });
    // Hides other site views and makes amazon the targetted one
    $('.SiteTable[data-module="amazon"]').addClass('active-SiteTable');
    $('.skuSummary').toggle();
    $('.skuSummary[data-module="amazon"]').toggle();
    $('.profileSummary').toggle()
    $('.sku-tasks-content-container').toggle()

    // $('.SiteTable[data-module="walmart"]').click(function (e) {
    //     $('.SiteTable[data-module="amazon"]').css('box-shadow', '1px 1px 15px rgb(1 1 1 / 20%)');
    //     $('.SiteTable[data-module="amazon"]').css('background', '#ffffff15');
    //     $('.SiteTable[data-module="walmart"]').css('box-shadow', '0 0 10px rgba(255, 255, 255, 0.7');
    //     $('.SiteTable[data-module="walmart"]').css('background', 'rgba(255, 255, 255, 0.15)');
    //     if (currentSite !== 'walmart') {
    //         if ($('#view-by-setting').prop('checked') == false) {
    //             if (currentSite.indexOf('+') !== -1) {
    //                 $('.sku-tasks-content-container').toggle()
    //                 $("#task-list").empty()
    //                 currentSite = 'walmart'
    //                 $('.skuSummary[data-module="walmart"]').toggle()
    //             } else {
    //                 currentSite = 'walmart'
    //                 $('.skuSummary[data-module="amazon"]').toggle()
    //                 $('.skuSummary[data-module="walmart"]').toggle()
    //             }
    //         } else {
    //             currentSite = 'walmart'
    //             $("#task-list").empty()
    //             $('.sku-tasks-content-container').hide()
    //             $('.profileSummary[data-module="amazon"]').hide()
    //             $('.profileSummary[data-module="walmart"]').show()

    //         }
    //     }
    // });
    if (document.amazonTasks.total == 0 && $('.SiteTable:visible').length > 0) {
        $('.SiteTable:visible')[0].click();
    }
    refreshList();
    console.log('Task Modal Filled')

    $(function() {
        // tooltip
        function onHoverToggleTooltip(e) {
            var $this = $(this),
                title = $this.attr('title'),
                type = e.type,
                offset = $this.offset(),
                xOffset = e.pageX - offset.left + 10,
                yOffset = e.pageY - offset.top + 30;
            if (type == 'mouseenter') {
                $this.data('tipText', title).removeAttr('title');
                $this.append('<span class="title">' + title + '</span>').fadeIn(250);
                $this.find('.title')
                    .css('top', (yOffset) + 'px')
                    .css('left', (xOffset) + 'px');
            } else if (type == 'mouseleave') {
                $this.attr('title', $this.data('tipText'));
                $this.find('.title').fadeOut().remove();
            } else if (type == 'mousemove') {
                $this.find('.title')
                    .css('top', (yOffset) + 'px')
                    .css('left', (xOffset) + 'px');
            }
        }
        $(document.querySelectorAll('#tasks .tooltips')).on({
            mouseenter: onHoverToggleTooltip,
            mouseleave: onHoverToggleTooltip,
            mousemove: onHoverToggleTooltip
        });
        // obfuscate this code...
    })
    resolve(true)

    setTimeout(function () {
        callback()
        resolve(true)
    }, 0)
    })
}

// shows the element, thisTasker gets called from the callback after instantiation
exports.show = function (callback) {
    if (thisTasker.showing === false) {
        if (document.currentOpenWindow) {
            document.currentOpenWindow.hide();
        }
        document.currentOpenWindow = thisTasker;
        thisTasker.showing = true;
        let taskstab = thisTasker.getElement();
        setTimeout(function () {
            $(taskstab[0]).removeClass(`${ thisTasker.hiddenClass }`)
        }, 100);
    }
    if (callback) {
        return callback
    }
}

// hides the element if we are switching to another menu
exports.hide = function () {
    let taskstab = thisTasker.getElement();
    $(taskstab[0]).addClass(`${ thisTasker.hiddenClass }`);
    thisTasker.showing = false;
}

// gets all the tasks from memory
exports.getTasks = function () {

    if (document.novatasks.length > 0) {

        document.novatasks.forEach(function (task) {
            thisTasker.addTask(task)
        })
    } else {
        console.log('No tasks to add')
    }
}

exports.clearTasks = function () {
    let myNode = document.getElementById('task-list');
    while (myNode.lastChild) {
        myNode.removeChild(myNode.lastChild);
    }
}

exports.addTaskButtonValues = function (taskID) {
    // console.log('adding click handlers for task '+taskID);
    $(`#row-${taskID} .square_button`).click(function (e) {
        let value = e.target.value;
        let index = thisTasker.findNovaTask(taskID);
        switch (value) {
            case "start":
                document.novatasks[index].start(false, true);
                break;
            case "stop":
                document.novatasks[index].stop(false, true);
                break;
            case "settings":
                document.novatasks[index].settings();
                break;
            case "delete":
                document.novatasks[index].delete(false);
                break;
        }
    })
}

let currentId = 0
exports.addTask = async function (taskOBJ, isNew = false, unchecked_array = [], profileEmail = false) {
    //console.log(taskOBJ)
    let task = {
        ...taskOBJ
    };
    if (task.billing) {
        task.billing_profile = task.billing;
    }

    task.current_price = 0;
    let watch_price,
        proxy_list,
        billing_profile,
        sku,
        site,
        mode,
        price;
    watch_price = task.watch_price;
    proxy_list = task.proxy_list.name;
    billing_profile = task.billing_profile.email;
    site = task.site;
    sku = task.sku;
    mode = task.mode;
    price = task.price;
    task.private = false
    for (let s = 0; s < document.productSkus.length; s++) {
        if (document.productSkus[s].sku == sku) {
            if (document.productSkus[s].private) {
                task.private = true
            }
            break;
        }
    }
    if (isNew) {
        task.id = await addNewTaskDB(task);

        // task.id = await addNewTaskDB(task);
        //console.log('done creating element for ' + task.id);
        //console.log(task);
        document.novatasks.push(new NovaTask(task, thisTasker));
    }


    if (profilesList.includes(task.billing_profile.id) == true) {
        $(`#${task.site + "-" + task.billing_profile.id}`).show()
        $(`#${task.site + "-" + task.billing_profile.id} > div.sku-left > div > div.sku-tasks > h4`).text(Number($(`#${task.site + "-" + task.billing_profile.id} > div.sku-left > div > div.sku-tasks > h4`).text()) + 1);
    } else {
        // console.log(task.billing_profile)
        profilesList.push(task.billing_profile.id)
        //  console.log('Adding account to profilelist')
        let newProfile = `<div style="align-items: flex-start" class="profile-task-container" data-module="${task.site.toLowerCase()}" id="${task.site + "-" + task.billing_profile.id}">
        
        <div class="sku-left profile-email-left">
        <div style="text-align:center;">
        <div>
            <img src="../Assets/img/profiles.svg" style="padding:5px; display:inline-block; display: inline-block; 
            vertical-align: middle;">
            <h4 class="profile-id"">${task.billing_profile.id}</h4>
        </div>
        <h4 class="sku-title profile-title-email">${task.billing_profile.email}</h4>
        </div>
        <div class="sku-stats">
        <div class="sku-tasks">
            <img class = "site-stat-photo" src="../Assets/img/activetasks.svg" alt="Amazon US">
            <h4>${1}</h4>
        </div>
        <div class="sku-carts">
            <img class = "site-stat-photo" src="../Assets/img/cartedtasks.svg" alt="Amazon US" >
            <h4>${0}</h4>
        </div>
        <div class="sku-checkouts">
            <img class = "site-stat-photo" src="../Assets/img/successtasks.svg" alt="Amazon US" >
            <h4>${0}</h4>
        </div>
        
    </div>
    <div class="sku-controls-wrapper" style='display: none;'>
    <button value="start" id="start-${ task.site + "-" + task.billing_profile.id }" onclick="" class="square_button start_button"></button>
    <button value="stop" id="stop-${ task.site + "-" + task.billing_profile.id }" onclick="" class="square_button stop_button pressed-square-button"></button>
    <button value="delete" id="delete-${ task.site + "-" + task.billing_profile.id }" onclick="" class="square_button delete_button"></button>
    </div>
            </div>`

        $(`.profileSummary[data-module="${task.site.toLowerCase()}"]`)
            .append(newProfile)

        $(`#${task.site + "-" + task.billing_profile.id}`).click(function () {
            if ($(`#start-${task.site + "-" + task.billing_profile.id}`).is(":hover") == false && $(`#stop-${task.site + "-" + task.billing_profile.id}`).is(":hover") == false && $(`#delete-${task.site + "-" + task.billing_profile.id}`).is(":hover") == false) {
                $(`.profileSummary[data-module="${task.site.toLowerCase()}"]`).toggle()
                renderProfileTasks(task.billing_profile.id)
                currentSite = currentSite + "+" + task.billing_profile.id
            }
        })

        $(`#start-${task.site + "-" + task.billing_profile.id}`).click(function (e) {
            $(`#${task.site + "-" + task.billing_profile.id} > div.sku-left > div > div.sku-tasks > h4`).css('color', '#6eeeff');
            //   console.log("CLicked individual start by profile")
            thisTasker.startByProfile(task.site, task.billing_profile.id)

        })
        $(`#stop-${task.site + "-" + task.billing_profile.id}`).click(function (e) {
            $(`#${task.site + "-" + task.billing_profile.id} > div.sku-left > div > div.sku-tasks > h4`).css('color', '#ff8585');
            //  console.log("CLicked Crd start by profle")
            thisTasker.stopByProfile(task.site, task.billing_profile.id)
        })
        $(`#delete-${task.site + "-" + task.billing_profile.id}`).click(function (e) {
            $(`#${task.site + "-" + task.billing_profile.id} > div.sku-left > div > div.sku-tasks > h4`).css('color', 'white');
            thisTasker.deleteByProfile(task.site, task.billing_profile.id)
        })

    }
    if (skusList.includes(task.sku)) {
        $(`#${task.sku}`).show()
        $(`#${task.sku} > div.sku-left > div > div.sku-tasks > h4`).text(Number($(`#${task.sku} > div.sku-left > div > div.sku-tasks > h4`).text()) + 1);
    } else {



        function splitTitle(string, number) {

            let base = string.split(" ");
            let first = "",
                second = "";
            wordarray = [];

            for (i = 0; i < base.length; i++) {
                if (i < number) {
                    first += base[i];
                    if (i != number - 1) {
                        first += " ";
                    }
                } else {
                    second += base[i]
                    if (i != base.length - 1) {
                        second += " ";
                    }
                }
            }
            wordarray.push(first);
            wordarray.push(second);
            return wordarray;

        }
        var product_photo = ''
        let itemname = splitTitle(task.product_description, 4);
        control_hide = "";
        skusList.push(task.sku)
        document.productSkus.forEach(function (product) {
            if (product.sku === task.sku) {
                task.photo = product.photo
            }
        })
        let newSku;
        if(task.site == "freebie"){
            let skuSplit = task.sku.split("-")
            let discount = skuSplit[0]
            let max_price = skuSplit[1].replace(/\_/, ".")
            newSku = `
            <div class="sku-container" data-module="${task.site.toLowerCase()}" id="${task.sku}">
                <div class="sku-left">
                    <div>
                        <h4 class="sku-title">${discount}% Min Discount</h4>
                        <h5 class="sku-sub-title">$${max_price} Max Price</h5>
                    </div>
                    <p style='color: rgba(255, 255, 255, 0.7)'></p>
                    <div class="sku-stats">
                        <div class="sku-tasks">
                            <img class = "site-stat-photo" src="../Assets/img/activetasks.svg" alt="Amazon US">
                            <h4>${1}</h4>
                        </div>
                        <div class="sku-carts">
                            <img class = "site-stat-photo" src="../Assets/img/cartedtasks.svg" alt="Amazon US" >
                            <h4>${0}</h4>
                        </div>
                        <div class="sku-checkouts">
                            <img class = "site-stat-photo" src="../Assets/img/successtasks.svg" alt="Amazon US" >
                            <h4>${0}</h4>
                        </div>
                    </div>
                    <div class="sku-controls-wrapper" style='display: none;'>
                        <button value="start" id="start-${ task.sku }" onclick="" class="square_button start_button"></button>
                        <button value="stop" id="stop-${ task.sku }" onclick="" class="square_button stop_button pressed-square-button"></button>
                        <button value="delete" id="delete-${ task.sku }" onclick="" class="square_button delete_button"></button>
                    </div>
                </div>
                <div class="sku-right">
                    <img class="sku-stat-photo" src="${task.photo}" onerror="javascript:this.src='https://novaauth.com/images/misc_placeholder.svg'">
                </div>
            </div>`
        }else{
            newSku = `
            <div class="sku-container" data-module="${task.site.toLowerCase()}" id="${task.sku}">
                <div class="sku-left">
                    <div>
                        <h4 class="sku-title">${itemname[0]}</h4>
                        <h5 class="sku-sub-title">${itemname[1]}</h5>
                    </div>
                    <p style='color: rgba(255, 255, 255, 0.7)'>${task.sku}</p>
                    <div class="sku-stats">
                        <div class="sku-tasks">
                            <img class = "site-stat-photo" src="../Assets/img/activetasks.svg" alt="Amazon US">
                            <h4>${1}</h4>
                        </div>
                        <div class="sku-carts">
                            <img class = "site-stat-photo" src="../Assets/img/cartedtasks.svg" alt="Amazon US" >
                            <h4>${0}</h4>
                        </div>
                        <div class="sku-checkouts">
                            <img class = "site-stat-photo" src="../Assets/img/successtasks.svg" alt="Amazon US" >
                            <h4>${0}</h4>
                        </div>
                    </div>
                    <div class="sku-controls-wrapper" style='display: none;'>
                        <button value="start" id="start-${ task.sku }" onclick="" class="square_button start_button"></button>
                        <button value="stop" id="stop-${ task.sku }" onclick="" class="square_button stop_button pressed-square-button"></button>
                        <button value="delete" id="delete-${ task.sku }" onclick="" class="square_button delete_button"></button>
                    </div>
                </div>
                <div class="sku-right">
                    <img class="sku-stat-photo" src="${task.photo}" onerror="javascript:this.src='https://novaauth.com/images/misc_placeholder.svg'">
                </div>
            </div>`
        }

        $(`.skuSummary[data-module="${task.site.toLowerCase()}"]`)
            .append(newSku)


        $(`#${task.sku}`).click(function () {
            if ($(`#start-${task.sku}`).is(":hover") == false && $(`#stop-${task.sku}`).is(":hover") == false && $(`#delete-${task.sku}`).is(":hover") == false) {
                $(`.skuSummary[data-module="${currentSite}"]`).toggle()
                renderSkuTasks(task.sku)
                currentSite += '+' + task.sku
            }
        })

        $(`#start-${task.sku}`).click(function (e) {
            $(`#${sku} > div.sku-left > div > div.sku-tasks > h4`).css('color', '#6eeeff');
            thisTasker.startBySku(task.sku)

        })
        $(`#stop-${task.sku}`).click(function (e) {
            $(`#${sku} > div.sku-left > div > div.sku-tasks > h4`).css('color', '#ff8585');
            thisTasker.stopBySku(task.sku)
        })
        $(`#delete-${task.sku}`).click(function (e) {
            $(`#${sku} > div.sku-left > div > div.sku-tasks > h4`).css('color', 'white');
            thisTasker.deleteBySku(task.sku)
        })
    }


}

function renderSkuTasks(sku) {
    document.novatasks.forEach(task => {
        if (task.sku === sku) {
            addTaskOld(task, 'sku')
        }
    })
    if(sku.includes('-')){
        //means freebie task
        let skuArray = sku.split('-')
        $('#tasks-container-info .item-info h1').text(`${skuArray[0]}% Min Discount`);
        $('#tasks-container-info .item-info h5').text(`$${skuArray[1]} Max Price`);
        $('#tasks-container-info .item-info img').attr("src", `https://novaauth.com/images/misc_placeholder.svg`);
    }else{
        var name;
        document.productSkus.forEach(item => {
            if (item.sku === sku) {
                name = item.product_description;
            }
        })
        $('#tasks-container-info .item-info h1').text(name);
        $('#tasks-container-info .item-info h5').text(sku);
        $('#tasks-container-info .item-info img').attr("src", `https://novaauth.com/images/products/${sku}.png`);
    }
    $('#tasks-container-info .item-info').show();
    $('#tasks-container-info .profile-info').hide();
    $('.sku-tasks-content-container').toggle()
}

function renderProfileTasks(profileid) {
    var email;
    document.novatasks.forEach(task => {
        if (task.billing_profile.id === profileid) {
            addTaskOld(task, 'profile')
            email = task.billing_profile.email;
        }
    })
    $('#tasks-container-info .item-info').hide();
    $('#tasks-container-info .profile-info').show();
    $('#tasks-container-info .profile-info h1').text(email);
    $('.sku-tasks-content-container').toggle()
}




// thisTasker adds 1 task as a child to the table
addTaskOld = async function (taskOBJ, renderType, profile) {

    //console.log(taskOBJ)
    let task = {
        ...taskOBJ
    };
    if (task.billing) {
        task.billing_profile = task.billing;
    }
    let task_description = task.product_description.slice(0, 50);
    let id_hide = "",
        sku_hide = "",
        desk_hide = "",
        profiles_hide = "",
        proxy_hide = "",
        status_hide = "",
        control_hide = "";

    if (renderType === 'sku') {
        sku_hide = "display: none"
        desk_hide = "display: none"
        $('#dataTable > thead > tr > th:nth-child(2)').hide()
        $('#dataTable > thead > tr > th:nth-child(3)').hide()
        $('#dataTable > thead > tr > th:nth-child(4)').show()
    } else if (renderType === 'profile') {
        $('#dataTable > thead > tr > th:nth-child(2)').show()
        $('#dataTable > thead > tr > th:nth-child(3)').show()
        $('#dataTable > thead > tr > th:nth-child(4)').hide()
        profiles_hide = "display: none"
    }


    task.current_price = 0;
    let watch_price,
        proxy_list,
        billing_profile,
        sku,
        site,
        mode,
        price;
    watch_price = task.watch_price;
    proxy_list = task.proxy_list.name;
    billing_profile = task.billing_profile.email;
    site = task.site;
    sku = task.sku;
    mode = task.mode;
    if (task.status.toLowerCase() == 'idle') {
        task.advancedStatus = 'Idle'
    }

    let newTask = `
    <tr id="row-${task.id}">
    <td class="task-info task-id" style="${ id_hide }">${ task.id }</td>
    <td class="task-info task-sku" style="${ sku_hide }">${ sku }</td>
    <td class="task-info task-desc" style="${ desk_hide }">${ task_description }</td>
    <td class="task-info task-profile" style="${ profiles_hide }">${ billing_profile }</td>
    <td class="task-info task-proxy" style="${ proxy_hide }">${ proxy_list }</td>
    <td class="task-status" id="status-${task.id}" style="${ status_hide }">${task.advancedStatus}</td>
    <td class="control-buttons" style="${ control_hide }">
            <div class="controls-wrapper">
            <button value="start" id="start-${ task.id }" onclick="" class="square_button start_button"></button>
            <button value="stop" id="stop-${ task.id }" onclick="" class="square_button stop_button pressed-square-button"></button>
            <button value="settings" id="settings-${ task.id }" onclick="" class="square_button settings_button"></button>
            <button value="delete" id="delete-${ task.id }" onclick="" class="square_button delete_button"></button>
            <!-- <button value="refresh" id="start-${ task.id }" onclick="" class="square_button refresh_button"></button> -->
            </div>
        </td>
    </tr>
    `;

    // controls what shows when opening view
    $(task_DOM_items).append(newTask);
    switch (task.advancedStatus) {
        case "Idle":
            $(`#status-${ task.id }`).css('color', 'white')
            $(`#start-${task.id}`).removeClass('pressed-square-button');
            $(`#stop-${task.id}`).addClass('pressed-square-button');
            break;
        case "Checkout Success":
            $(`#status-${ task.id }`).css('color', '#4effac')
            $(`#start-${task.id}`).removeClass('pressed-square-button');
            $(`#stop-${tasks.id}`).addClass('pressed-square-button');
            break;
        case "Monitoring Cloud 🛒":
            $(`#status-${ task.id }`).css('color', '#6eeeff')
            $(`#start-${task.id}`).addClass('pressed-square-button');
            $(`#stop-${task.id}`).removeClass('pressed-square-button');
            break;
        case "Monitoring Cloud":
            $(`#status-${ task.id }`).css('color', '#6eeeff')
            $(`#start-${task.id}`).addClass('pressed-square-button');
            $(`#stop-${task.id}`).removeClass('pressed-square-button');
            break;
        case "Attempting ATC":
            $(`#status-${ task.id }`).css('color', '#ffbc59')
            $(`#start-${task.id}`).addClass('pressed-square-button');
            $(`#stop-${task.id}`).removeClass('pressed-square-button');
            break;
        case "Checkout Failed":
            $(`#status-${ task.id }`).css('color', '#ff36ff')
            $(`#start-${task.id}`).addClass('pressed-square-button');
            $(`#stop-${task.id}`).removeClass('pressed-square-button');
            break;
        case "Item OOS":
            $(`#status-${ task.id }`).css('color', '#ff8585')
            $(`#start-${task.id}`).addClass('pressed-square-button');
            $(`#stop-${task.id}`).removeClass('pressed-square-button');
            break;
        case "Carted":
            $(`#status-${ task.id }`).css('color', '#9cffca')
            $(`#start-${task.id}`).addClass('pressed-square-button');
            $(`#stop-${task.id}`).removeClass('pressed-square-button');
            break;
        case "Placing Order":
            $(`#status-${ task.id }`).css('color', '#9cffca')
            $(`#start-${task.id}`).addClass('pressed-square-button');
            $(`#stop-${task.id}`).removeClass('pressed-square-button');
            break;
    }
    thisTasker.addTaskButtonValues(task.id);
    newTask = null;
}


exports.deleteTask = function (taskid) {


    console.log('deleting task ' + taskid);
    //Remove task row from the DOM
    let index = thisTasker.findNovaTask(taskid);
    document.novatasks.splice(index, 1);
    removeTaskDB(taskid);

}

exports.importTasks = function () {
    // work on implementing csv task file imports
}

exports.hideModal = function () {
    $('#new-tasks-submit').prop('disabled', true)
    $('#new-task-form')[0].reset();
    $('#product-image-container').removeClass('fadeIn');
    $('#tasks-modal').addClass(thisTasker.hiddenClass);
    $(".main-task-content-container").show();
}

exports.showModal = function (opt, task = null) {
    $(".main-task-content-container").hide();
    $(`#item-list input:checked`).prop('checked', false).parent().parent().css({
        "background-color": ""
    }); //unselect all items when shown
    itemSelectedCount();
    let profileSelectBox = document.getElementById("account-profile");
    $("#item-list-container").hide();
    console.log('opt:' + opt)
    console.log('curr:' + currentSite)
    if (opt === 'all') {
        $('#edit-items').parent().hide();
        $('.form-sections').css({
            'gap': '0',
            'flex-direction': 'column-reverse'
        });
        if (profileSelectBox.hasAttribute('multiple') == true) {
            profileSelectBox.removeAttribute('multiple')
        }
        let current_mode = $('select[name="mode-select"] option:selected').val()
        if (current_mode == 'Cloud') {
            $("#article-sku-wrapper").hide()
            $("#item-name-wrapper").hide();
            $(".normal-group").hide()
            $(".cloud-group").show();
        } else {
            $("#article-sku-wrapper").show()
            $("#item-name-wrapper").show();
            $(".normal-group").show()
            $(".cloud-group").hide();
        }
        if(currentSite.includes("freebie")){
            $("#article-sku-wrapper").hide()
        }
        $('#tasks-modal .modal-title').text('Edit All Tasks');
        $('.select-profile-copy').hide();
        $('#tasks-modal #new-tasks-submit').text('Update All Tasks');
        let tasker = this;
        $('select#account-profile').empty();
        $('select#account-profile-copy').empty();
        $('.select-group[data-label="site-select"]').hide();
        if (!currentSite.includes("+") || (currentSite.includes("+") && !$('#view-by-setting').is(':checked'))) {
            $('.select-profile').hide()
        } else {
            $('.select-profile').show()
        }

        $('select#proxy-group').empty();
        let profiles = document.novaprofiles;
        let proxyGroups = document.nova_proxys;
        let module = $('#sites-module').val();
        if (module.includes('mazon')) {
            $('#smile').show();
            $('.smile-text').show();
        } else {
            $('#smile').hide();
            $('.smile-text').hide();
        }
        // console.log('module: '+module)
        var Profile_result = Object.keys(profiles).map(function (index) {
            return [Number(index), profiles[index]]
        });
        $('select#account-profile').append(`<option value="null"></option>`)

        Profile_result.forEach(function (profile) {
            // console.log(profile[1].module)
            if (profile[1].module.toLowerCase() === module.toLowerCase()
            || (module.toLowerCase() === 'freebie' && profile[1].module.toLowerCase() === 'amazon')) {
                $('select#account-profile').append(`<option value="${profile[1].id}">${profile[1].email}</option>`)
            }
        })
        $('#account-profile').prop('selectedIndex', 0); //select first one automatically
        var Proxy_result = Object.keys(proxyGroups).map(function (index) {
            return [Number(index), proxyGroups[index]]
        });
        $('select#proxy-group').append(`<option data-name="null" value="null"></option>`)
        if (currentSite.includes('mazon')) {
            $('select#proxy-group').append(`<option data-name="Local IP" class="local-ip" value="Local IP">Local IP</option>`);
        }
        Proxy_result.forEach(function (proxy) {
            // console.log(proxy[1])
            $('select#proxy-group').append(`<option data-name="${proxy[1].name}" value="${proxy[1].id}">${proxy[1].name}</option>`)
        })
        $('#offer-id').val('');
        $('#max-cart-attempts').val(null);
        $('#max-checkout-attempts').val(null);
        $('#attempts-delay').val(null);
        $('#threads').val(null);
        $('#item-quantity').val(null);
        $('#is-new-task').val('all');
    } else {
        //For adding profiles add a multiple select box; otherwise ensure it is only a dropdown
        if (opt === "add") {
            if (profileSelectBox.hasAttribute("multiple") == false) {
                profileSelectBox.setAttribute("multiple", "")
            }
        } else {
            if (profileSelectBox.hasAttribute('multiple') == true) {
                profileSelectBox.removeAttribute('multiple')
            }
        }
        let current_mode = $('select[name="mode-select"] option:selected').val()
        if (current_mode == 'Cloud') {
            $("#article-sku-wrapper").hide()
            $("#item-name-wrapper").hide();
            $(".normal-group").hide()
            $(".cloud-group").show();
        } else {
            $("#article-sku-wrapper").show()
            $("#item-name-wrapper").show();
            $(".normal-group").show()
            $(".cloud-group").hide();
        }
        if(currentSite.includes("freebie")){
            $("#article-sku-wrapper").hide()
        }
        let tasker = this;
        $('select#account-profile').empty();
        $('select#account-profile-copy').empty();
        $('select#proxy-group').empty();


        if ($('#sites-module').val().includes('mazon')) {
            $('select#proxy-group').append(`<option data-name="Local IP" class="local-ip" value="Local IP">Local IP</option>`);
        }

        let proxyGroups = document.nova_proxys;
        var Proxy_result = Object.keys(proxyGroups).map(function (index) {
            return [Number(index), proxyGroups[index]]
        });
        Proxy_result.forEach(function (proxy) {
            // console.log(proxy[1])
            $('select#proxy-group').append(`<option data-name="${proxy[1].name}" value="${proxy[1].id}">${proxy[1].name}</option>`)
        })

        $('.select-group[data-label="site-select"]').show();
        if (opt === "edit") {
            // console.log('editing task');
            $('.select-profile-copy').hide();
            $('#edit-items').parent().hide();
            $('.form-sections').css({
                'gap': '0',
                'flex-direction': 'column-reverse'
            });
            $('#tasks-modal .modal-title').text('Edit Task');
            $('#tasks-modal #new-tasks-submit').text('Update Task');
            $('#article-sku').val(task.sku);
            $(`#task-mode option[value="${task.mode}"]`).prop('selected', true);
            if (task.sku_verified == true) {
                $('#product-image-container').css('background', task.photo);
                $('#product-image-container').addClass('fadeIn')
            } else {
                //console.log('sku not verified')
            };

            $('.select-profile').show()
            $('.select-group[data-label="site-select"]').hide();

            $(`select[name="module-selection"] option[value="${task.site}"]`).prop('selected', true);
            $('#product-description').val(task.product_description);
            //   console.log(task.proxy_list.id)
            $(`#proxy-group option[value="${task.proxy_list.id}"]`).prop('selected', true);
            $('#watch-price').val(task.watch_price);
            console.log(task.item_quantity)
            $('#item-quantity').val(task.item_quantity);
            $('#min-delay').val(task.min_delay);
            $('#max-delay').val(task.max_delay);
            $('#smile').prop('checked', task.smile);
            $('#endless').prop('checked', task.endless);
            $('#is-new-task').val('false');
            $('#existing-task-id').val(task.id);
            $('#offer-id').val(task.offerID);
            $('#max-cart-attempts').val(task.max_cart_attempts);
            $('#max-checkout-attempts').val(task.max_checkout_attempts);
            $('#attempts-delay').val(task.attempts_delay);

            $('#tasks-modal').attr("task-edit", task.id);
            let current_mode = $('select[name="mode-select"] option:selected').val()
            if (current_mode == 'Cloud') {
                $("#article-sku-wrapper").show()
                $("#item-name-wrapper").hide();
                $(".normal-group").hide()
                $(".cloud-group").show();
            } else {
                $("#article-sku-wrapper").show()
                $("#item-name-wrapper").show();
                $(".normal-group").show()
                $(".cloud-group").hide();
            }

            if (task.site == 'freebie') {
                $('#min-discount').val(task.freebie.min_discount);
                $('#max-freebie-price').val(task.freebie.max_price);
                $("#article-sku-wrapper").hide()
            }
            checkFormValues();
        } else {
            $('#tasks-modal .modal-title').text('Create New Task');
            $('#tasks-modal #new-tasks-submit').text('Create Task');
            $("#edit-items").parent().show();
            $('#new-task-form .form-right').show();
            $('.form-sections').css({
                'gap': '14px',
                'flex-direction': ''
            });
            $('#is-new-task').val('true');
            $('#item-quantity').val(1);
            $('.select-profile').show();
            $('.select-profile-copy').show();
        }
        let profiles = document.novaprofiles;
        let module = $('select[name="module-selection"] option:selected').val();
        if (module.includes('mazon')) {
            $('.freebie-options').hide();
            $('.select-profile-copy').show();
            $('#endless').show();
            $('.endless-text').show();
            $('#smile').show();
            $('.smile-text').show();
        } else if(module.toLowerCase() == "walmart") {
            $('.freebie-options').hide();
            $('.select-profile-copy').show();
            $('#endless').show();
            $('.endless-text').show();
            $('#smile').hide();
            $('.smile-text').hide();
        } else if(module.toLowerCase() == "freebie"){
            $('.freebie-options').show();
            $('.select-profile-copy').hide();
            $('#endless').hide();
            $('.endless-text').hide();
            $('#smile').hide();
            $('.smile-text').hide();
        }
        document.querySelectorAll('.item-row').forEach(function (f) { //hide all items on load
            $(f).prop('checked', false);
            $(f).hide();
        });
        document.querySelectorAll(`.item-row[data-site='${module.toLowerCase()}']`).forEach(function (g) { //show items from selected site
            $(g).show();
        });
        // console.log('module: '+module)
        var Profile_result = Object.keys(profiles).map(function (index) {
            return [Number(index), profiles[index]]
        });
        Profile_result.forEach(function (profile) {
            // console.log(profile[1].module)
            if (profile[1].module.toLowerCase() === module.toLowerCase()
            || (module.toLowerCase() === 'freebie' && profile[1].module.toLowerCase() === 'amazon')) {
                $('select#account-profile').append(`<option value="${profile[1].id}">${profile[1].email}</option>`)
            }
        })
        var Profile_result_inuse = [];
        for (var taskX of document.novatasks) {
            if (taskX.site.toLowerCase() == module.toLowerCase() && !Profile_result_inuse.includes(taskX.billing_profile.id)) {
                Profile_result_inuse.push(taskX.billing_profile.id);
                $('select#account-profile-copy').append(`<option value="${taskX.billing_profile.id}">${taskX.billing_profile.email}</option>`)
            }
        };
        if (opt === "add") {
            $('#account-profile').prop('selectedIndex', 0); //select first one automatically
        } else if (opt === "edit") {
            $(`#account-profile option[value="${task.billing_profile.id}"]`).prop('selected', true);
        }
    }
    $('#tasks-modal').removeClass(thisTasker.hiddenClass);
}

let itemList = "";
let itemLength = 0
async function getItemList() {
    try {
        document.productSkus = [];
        var res = '';
        res = await ipcRenderer.invoke('get-items').then(function (result) {
            return result;
        }).catch();
        var lines = res;
        var str = ``;
        try {
            let b = 0;
            for (var i in lines) {
                if (parseInt(lines[i].priority) >= 1 && lines[i].sku !== "FREEITEM") {
                    itemname = lines[i].name;
                    sku = lines[i].sku;
                    itemimg = 'https://novaauth.com/images/products/' + sku + '.png';
                    wp = lines[i].price;
                    priority = lines[i].priority;
                    offerid = lines[i].offerid;
                    site = lines[i].site;
                    link = `https://www.amazon.com/dp/product/${sku}`;

                    switch (site) {
                        case 'amazonca':
                            link = `https://www.amazon.ca/dp/product/${sku}`;
                            break;
                        case 'amazonuk':
                            link = `https://www.amazon.co.uk/dp/product/${sku}`;
                            break
                        case 'amazonjp':
                            link = `https://www.amazon.co.jp/dp/product/${sku}`;
                            break
                        case 'amazonit':
                            link = `https://www.amazon.it/dp/product/${sku}`;
                            break
                        case 'Walmart':
                            link = `https://www.walmart.com/ip/seort/${sku}`
                            break
                    }
                    str += `<tr class="item-row" data-site="${site.toLowerCase()}" style="/*display:none;*/" sku="${sku}"><td><input class="sku-checkbox" type="checkbox" data-id="${b}" name="sku" value="${sku}"></td><td class="item-table-photo"><img src="${itemimg}" style="pointer-events: none;" onerror="javascript:this.src='https://novaauth.com/images/misc_placeholder.svg'"></td><td class="item-description" style="font-size: 10px;" class="product_name"><div class="item-description-wrapper"><a class="item-link" url="${link}">${itemname}</a></div></td><td class="watch_price">${wp}</td><td style="display:none;">${sku}</td></tr>`;
                    document.productSkus.push({
                        product_description: itemname,
                        sku: sku,
                        watch_price: wp,
                        photo: itemimg,
                    })
                    b++;
                    itemLength = b
                }
            }
        } catch (error) {
            console.log(error)
        }

        itemList = str;
    } catch (error) {
        console.log(error)
    }
}
try {
    exports.storage = JSON.parse(localStorage.getItem('custom-items')) || [];
} catch (error) {
    exports.storage = []
}

exports.save = function () {
    localStorage.setItem('custom-items', JSON.stringify(thisTasker.storage))
}

exports.addCustomSkuToModal = function (sku, name, site, maxPrice) {
    console.log("Adding custom sku to task modal")
    try {

        link = `https://www.amazon.com/dp/product/${sku}`;

        switch (site) {
            case 'amazonca':
                link = `https://www.amazon.ca/dp/product/${sku}`;
                break;
            case 'amazonuk':
                link = `https://www.amazon.co.uk/dp/product/${sku}`;
                break
            case 'amazonjp':
                link = `https://www.amazon.co.jp/dp/product/${sku}`;
                break
            case 'amazonit':
                link = `https://www.amazon.it/dp/product/${sku}`;
                break
            case 'Walmart':
                link = `https://www.walmart.com/ip/seort/${sku}`
                break
        }
        str = `<tr class="item-row" data-site="${site.toLowerCase()}" style="/*display:none;*/" sku="${sku}"><td><input class="sku-checkbox" type="checkbox" data-id="${itemLength}" name="sku" value="${sku}"></td><td class="item-table-photo"><img src="${'https://novaauth.com/images/products/' + sku + '.png'}" style="pointer-events: none;" onerror="javascript:this.src='https://novaauth.com/images/misc_placeholder.svg'"></td><td class="item-description" style="font-size: 10px;" class="product_name"><div class="item-description-wrapper"><a class="item-link" url="${link}">${sku + ": " + name}</a><button type="button" class="custom-sku-remove" id=custom${sku}>Remove Item</button></div></td><td class="watch_price">${maxPrice}</td><td style="display:none;">${sku}</td></tr>`;
        
        document.productSkus.push({
            product_description: name,
            sku: sku,
            watch_price: maxPrice,
            photo: ('https://novaauth.com/images/products/' + sku + '.png'),
            private: true,
        })
        
        $('#item-list tbody').append(str);
        $( `#custom${sku}` ).on('click', function() {
            console.log("Removing sku")
            for (let i = 0; i < thisTasker.storage.length; i++) {
                if (thisTasker.storage[i].sku == sku) {
                    thisTasker.storage.splice(i, 1);
                    break;
                }
            }
            for (let i = 0; i < document.productSkus.length; i++) {
                if (document.productSkus[i].sku == sku) {
                    document.productSkus.splice(i, 1);
                    break;
                }
            }
            thisTasker.save()
            refreshList()
          });
        itemLength++
        var dup_found = false
        try {
            thisTasker.storage.forEach(function (foundsku) {
                if (foundsku.sku == sku) {
                    dup_found = true
                }
            })
        } catch (error) {
            console.log(error)
        }
        if (dup_found == false) {
            thisTasker.storage.push({
                name: name,
                sku: sku,
                site: site.toLowerCase(),
                watch_price: maxPrice,
                private: true,
            })
            thisTasker.save()
        } else {
            console.log("dup found not saving custom sku")
        }

    } catch (error) {
        console.log(error)
    }
}

async function refreshList() {
    await getItemList();
    $('.item-row').each(function () {
        $(this).remove();
    })
    $('#item-list tbody').append(itemList);
    document.querySelectorAll('.item-row').forEach(function (f) { //hide all items on load
        $(f).prop('checked', false);
        $(f).hide();
    });
    document.querySelectorAll(`.item-row[data-site='${$('select[name="module-selection"] option:selected').val().toLowerCase()}']`).forEach(function (g) { //show items from selected site
        $(g).show();
    });
    try {
        thisTasker.storage.forEach(function (foundsku) {
            thisTasker.addCustomSkuToModal(foundsku.sku, foundsku.name, foundsku.site, foundsku.watch_price || "0")
        })
            
    } catch (error) {
        console.log(error)
    }
    var isMouseDown = false;
    $('.item-row').mousedown(function () {
        isMouseDown = true;
        let clickedRow = $(this);
        let isChecked = $(`input[value="${clickedRow.attr('sku')}"]:visible`)[0].checked;
        $(`input[value="${clickedRow.attr('sku')}"]:visible`).prop('checked', !isChecked);
        if (!isChecked) {
            clickedRow.css({
                "background-color": "#222222"
            });
        } else {
            clickedRow.css({
                "background-color": ""
            });
        }
        return false;
    }).mouseover(function () {
        if (isMouseDown) {
            let clickedRow = $(this);
            let isChecked = $(`input[value="${clickedRow.attr('sku')}"]:visible`)[0].checked;
            $(`input[value="${clickedRow.attr('sku')}"]:visible`).prop('checked', !isChecked);
            if (!isChecked) {
                clickedRow.css({
                    "background-color": "#222222"
                });
            } else {
                clickedRow.css({
                    "background-color": ""
                });
            }
        }
    })
    $(document).mouseup(function () {
        isMouseDown = false;
    });
    $('input[name="sku"]').on('click', function () { //i think this double clicks it so they can click the whole row
        $(this).prop('checked', !$(this)[0].checked);
    });

    $('.item-link').on('click', function () {
        shell.openExternal($(this).attr('url'))
    });
}

exports.CreateModal = async function () {
    $('body').append(`
    <div id="tasks-modal" class="modal-message-window ${ thisTasker.hiddenClass }" style="grid-template-columns: 1fr;
    grid-gap: 20px;
    justify-items: end;">
    <div class="modal-window-contents" style="width: 800px; max-height: 600px;">
        <div class="modal-window-controls">
            <div class="modal-close"></div>
        </div>
        <!--<div id="product-image-container"></div>-->
        <div class="modal-inner-contents">
            <form id="new-task-form">
                <h3 class="modal-title">Create New Task</h3>
                <div class="modal-body" class="task-creation-modal">
                    <div class="form-sections">
                        <div class="form-left">
                            <div>
                                <div class="select-group" data-label="site-select">
                                    <label for="module-selection">Site</label>
                                    <select class="select" name="module-selection" id="sites-module">
                                        <option value="Amazon">Amazon</option>
                                        <option value="Walmart">Walmart</option>
                                        <option value="amazonca">Amazon CA</option>
                                        <option value="amazonuk">Amazon UK</option>
                                        <option value="amazonjp">Amazon JP</option>
                                        <option value="amazonit">Amazon IT</option>
                                        <option value="freebie">Freebies</option>
                                    </select>
                                </div>
                                <div class="select-group">
                                    <div id="article-sku-wrapper">
                                        <label for="sku-number">Item SKU</label>
                                        <input id="article-sku" readonly type="text" name="sku-number" placeholder="SKU/ASIN">
                                    </div>
                                </div>
                                <div id="item-name-wrapper">
                                    <label for="description">Item Name</label>
                                    <textarea id="product-description" name="description" cols="30" rows="3"
                                        maxlength="70" style="resize:none;" value="Item Name"></textarea>
                                </div>
                                <div class="mode-select-group">
                                    <label for="mode-select">Task Mode</label>
                                    <select class="select" name="mode-select" id="task-mode">
                                        <option value="Cloud">Cloud</option>
                                        <option value="Normal">Normal</option>
                                        <!--<option value="ATC">ATC</option>-->
                                    </select>
                                </div>
                                <div>
                                    <div class="select-group">
                                        <label for="proxy-select">Proxy Group</label>
                                        <select class="select" name="proxy-select" id="proxy-group">
                                        </select>
                                    </div>
                                    <div class="atc-group">
                                    </div>
                                    <div class="cloud-group">
                                        <!--<p>You may only checkout monitored items</p>-->
                                        <!--<p>Only list items to the right are monitored</p>-->
                                    </div>
                                    <!--<div class="normal-group">
                                    <div class="select-group">
                                    <label for="price-text">Watch Price</label>
                                    <input type="text" id="watch-price" value="10" min="1" name="Watch Price">
                                    <label for="quantity-text">Item Quantity</label>
                                    <input type="number" id="item-quantity" value="1" min="1" name="Item Quantity">
                                    </div>
                                    <div class="select-group">
                                    <label for="min-delay-text">Min Delay</label>
                                    <input type="text" id="min-delay" value="4000" min="0" name="Min Delay">
                                    <label for="max-delay-text">Max Delay</label>
                                    <input type="text" id="max-delay" value="6000" min="1" name="Max Delay">
                                    </div>
                                    <p>Proxies List Required for Normal Mode</p>
                                    </div>-->
                                    <div class="advanced-group">
                                        <!--<div class="select-group">
                                        <label for="offer-id-text">Offer ID</label>
                                        <input type="text" id="offer-id" name="Offer ID" placeholder="Optional">
                                        </div>-->
                                        <div class="select-group">
                                            <label for="max-cart-attempts">Cart Attempts</label>
                                            <input type="text" id="max-cart-attempts" value="10" min="5"
                                                name="Max Cart Attempts">
                                            <label for="max-checkout-attempts">Checkout Attempts</label>
                                            <input type="text" id="max-checkout-attempts" value="25" min="5"
                                                name="Max Checkout Attempts">
                                        </div>
                                        <div class="select-group">
                                            <label for="attempts-delay">Attempts Delay</label>
                                            <input type="text" id="attempts-delay" placeholder="ms" min="5" value="500"
                                                name="Attempts Delay">
                                            <label for="quantity-text">Item Quantity</label>
                                            <input type="number" id="item-quantity" min="1" name="Item Quantity">
                                        </div>
                                        <div class="select-group freebie-options">
                                            <label for="min-discount">Minimum Discount</label>
                                            <input type="number" id="min-discount" placeholder="%" min="50" max="100" value="100"
                                                name="Minimum Discount">
                                            <label for="max-freebie-price">Maximum Price</label>
                                            <input type="number" id="max-freebie-price" placeholder="$" min="0" step="0.01" value="0.00" name="Maximum Price">
                                        </div>
                                        <div style="margin-top:17px;" class="task-checkboxes">
                                            <input type="checkbox" class="task-options-checkbox" name="smile"
                                                id="smile">
                                            <label style="margin-left:5px;" class="smile-text" for="smile">Smile</label>
                                            <input type="checkbox" class="task-options-checkbox" name="endless"
                                                id="endless">
                                            <label style="margin-left:5px;" class="endless-text" for="endless">Endless</label>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="form-right">
                            <div class="select-group select-profile">
                                <label for="account-select">Profile</label>
                                <select class="select" name="account-select" id="account-profile">
                                </select>
                            </div>
                            <div class="select-group select-profile-copy">
                                <label for="account-select-copy">Copy Item List</label>
                                <select class="select" name="account-select-copy" id="account-profile-copy">
                                </select>
                                <div style="display: inline-block; margin-left:15px">
                                    <button id="edit-items" class="inline-item btn btn-secondary btn-small">Edit Items</button>
                                </div>
                                <button id="copy-items" class="inline-item btn btn-secondary btn-small">Copy Items</button>
                                <a id="edit-items-count" style="display: block; opacity: 0.5;"><span>0</span> items selected</a>
                            </div>
                            <input type="hidden" id="is-new-task" value="true">
                            <input type="hidden" id="existing-task-id" value="">
                    </div>
                    <button style="display: block; position: absolute; bottom: 15px; right: 50%; transformX(50%);" id="new-tasks-submit" onClick="" class="btn" disabled>Create Task</button>
                </div>
            </form>
        </div>
    </div>
    <div class="close-modal" style="z-index:-1;width:100%;height:100%;top:0;left:0;position:fixed;">
    </div>
    </div>
    <div id="item-list-container">
        <div id="item-list" style="margin-top: 5vh;">
            <div class="items-close"></div>
            <div id="item-search-box-wrapper">
                <input style="border-radius: 5px; margin-bottom: 6px; height: 28px;" placeholder="Search" id="item-list-search"
                    type="text"></input>
            </div>
            <div class="table-container">
                <table>
                    <tbody>
                        <tr>
                            <th style="min-width:50px!important; max-width:50px!important;padding: 5px;"><button id="select-all"
                                    value="false" class="inline-item btn btn-secondary btn-small">All</button></th>
                            <th><button id="refresh-items" class="inline-item btn btn-secondary btn-small">Refresh</button></th>
                            <th style="min-width:188px!important; max-width:188px!important;padding: 5px;">Name</th>
                            <th>Price</th>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div id="item-list-bottom" style="height: 46px;">
                <button id="item-list-done" class="btn" style="margin-top: 5px;">Done</button>
            </div>
        </div>
        <div id="item-list-bg"></div>
    </div>
    `)
}

exports.findNovaTask = function (taskID) {
    return document.novatasks.map(function (e) {
        return e.id;
    }).indexOf(taskID);

}

exports.updateNovaTask = function (taskID, status) {

    taskIndex = document.novatasks.map(function (e) {
        if (e.id == taskID) {
            e.status = status
        }
    })

}
exports.updateAdvancedNovaTask = function (taskID, status) {

    taskIndex = document.novatasks.map(function (e) {
        if (e.id == taskID) {
            e.advancedStatus = status
        }
    })

}

function itemSelectedCount() {
    $('#edit-items-count span').text(
        $('.item-row input:checked').length
    );
}
}catch(err){
    console.log(err)
}