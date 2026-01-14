const crypto = require("crypto")
const hkdf = require("futoin-hkdf");
const axios = require("axios");

const m3url = 'https://mmg.whatsapp.net/o1/v/t62.7118-24/f1/m236/up-oil-image-80d77e01-f912-4f06-971a-363ebe9e561c?ccb=9-4&oh=01_AdQKq-2vQ_TA-zBlwl0RG1NdqRdLlIheSZDWjA-9ywxE4Q&oe=650A7180&mms3=true'
const mediaKey = 'NgobrowXuSpq6ww+Ao359tcU5UHEmk7c6QMmPJn0I6Q='
const mimetype = 'image'

const MediaKeyInfo = {
    AUDIO: "WhatsApp Audio Keys",
    DOCUMENT: "WhatsApp Document Keys",
    GIF: "WhatsApp Video Keys",
    IMAGE: "WhatsApp Image Keys",
    PRODUCT: "WhatsApp Image Keys",
    PTT: "WhatsApp Audio Keys",
    STICKER: "WhatsApp Image Keys",
    VIDEO: "WhatsApp Video Keys",
    HISTORY_SYNC: "WhatsApp History Keys"
}

const getMediaKeyInfo = (type) => {
    return MediaKeyInfo[type.toUpperCase()] ? MediaKeyInfo[type.toUpperCase()] : null;
}

const decryptE2EMedia = (mediaKey, encrypted, type) => {
    type = getMediaKeyInfo(type)
    if (!type) {
        throw "MediaKeyInfo不能为空或null"
    }

    if (typeof mediaKey == 'string') {
        mediaKey = new Buffer(mediaKey, 'base64')
    }

    if (typeof encrypted == 'string') {
        encrypted = new Buffer(encrypted, 'base64')
    }

    let mediaKeyExpanded = encrypted.length,
        file = encrypted.slice(0, -10),
        macFile = encrypted.slice(-10, mediaKeyExpanded),
        hkdf_result = hkdf(mediaKey, 112, { info: type }),
        iv = hkdf_result.slice(0, 16),
        cipherKey = hkdf_result.slice(16, 48),
        macKey = hkdf_result.slice(48, 80)

    let validator = crypto.createHmac("sha256", macKey).update(Buffer.concat([iv, file])).digest(),
        macSign = validator.slice(0, 10);
    console.log(macSign.toString("base64"), macFile.toString("base64"))
    if (macSign.toString("base64") != macFile.toString("base64")) {
        throw "签名不匹配，解密中止"
    }
    let decipher = crypto.createDecipheriv('aes-256-cbc', cipherKey, iv),
        decrypted = decipher.update(file);

    return decrypted
}

const bufferToBase64Async = (buffer) => {
    return new Promise((resolve, reject) => {
        const base64 = buffer.toString('base64');
        resolve(base64);
    });
}

axios.get(m3url, { responseType: 'arraybuffer' })
    .then(async response => {
        const buffer = Buffer.from(response.data);
        const media = decryptE2EMedia(mediaKey, buffer, mimetype)
        const base = await bufferToBase64Async(media)
        console.log(base)
    })
    .catch(error => {
        console.error('请求出错：', error);
    });

