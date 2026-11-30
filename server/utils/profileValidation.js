const phoneRegex = /^[+]*[(]{0,1}[0-9]{1,4}[)]{0,1}[-\s\./0-9]*$/
const urlRegex = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/

function isValidPhone(phone) {
  return phoneRegex.test(phone)
}

function isValidUrl(url) {
  return urlRegex.test(url)
}

module.exports = { isValidPhone, isValidUrl }