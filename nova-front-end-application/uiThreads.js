const bytenode = require('bytenode');
const v8 = require('v8');
const workerpool = require('workerpool');



function JSONparse(input) {
    //console.log('parsing')
    return JSON.parse(input)
}

function JSONstringify(input) {
    return JSON.stringify(input)
}



workerpool.worker({
    JSONparse: JSONparse,
    JSONstringify : JSONstringify
  });