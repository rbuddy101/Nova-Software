'use strict';

const bytenode = require('bytenode');
const v8 = require('v8');
const fs = require('fs');

v8.setFlagsFromString('--no-lazy');

//bytenode.compileFile('./bytenoder.js', './main.jsc');

if(fs.existsSync('./main.js')){
    require('./main.js')
}else{
    require('./main.jsc')
}