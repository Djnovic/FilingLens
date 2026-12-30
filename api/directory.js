import {directoryAPI} from '../web/src/directory.js'

export default {
  async fetch(request) {
    if (request.method !== 'GET') return new Response(null, {status:405})
    return directoryAPI()
  }
}
