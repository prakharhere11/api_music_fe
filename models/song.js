const mongoose = require('mongoose');

const songSchema = new mongoose.Schema({
    artistName: {
        type: String,
        required: true
    },
    trackName: {
        type: String,
        required: true
    },
    albumName: String, 
    songUrl: {
        type: String,
        required: true
    },
    publicId: { 
        type: String,
        required: true
    },
    uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: false
    }
}, { timestamps: true });

const Song = mongoose.model("Song", songSchema);

module.exports = Song;


