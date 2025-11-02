const path = require("path");
const express = require("express");
const multer = require("multer");
const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const mongoose = require('mongoose');
const cookieParser = require("cookie-parser");

const app = express();
const PORT = process.env.PORT || 8080;

cloudinary.config({ 
  cloud_name: 'dyhqnodyl', 
  api_key: '372234761476614',      
  api_secret: 'E6R0ea_yJd6E3wQNBlaA-Yqryiw'
});

const MONGO_URI = process.env.MONGO_URI || "mongodb+srv://test-t:EIAIPD78JleAeRax@cluster-crud.bntz60r.mongodb.net/musicplayer";
mongoose.connect(MONGO_URI)
  .then(() => console.log("MongoDB Connected successfully!"))
  .catch(err => console.error("MongoDB Connection Error:", err));

const User = require('./models/user');
const Song = require('./models/song');

const userRoute = require('./routes/user');
const { checkForAuthenticationCookie } = require("./middlewares/authentication");

app.set("view engine", "ejs");
app.set("views", path.resolve("./views"));

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(cookieParser());
app.use(checkForAuthenticationCookie("token"));

const storage = multer.diskStorage({
    destination: function(req, file, cb) {
        return cb(null, './uploads');
    },
    filename: function (req, file, cb) {
        return cb(null, `${Date.now()}-${file.originalname}`);
    },
});

const upload = multer({ storage });

app.get("/", async (req, res) => {
    try {
        let songs = [];
        if (req.user && req.user._id) {
            songs = await Song.find({ uploadedBy: req.user._id }).sort({ createdAt: -1 });
        }
        return res.render("homepage", { 
            songs: songs,
            user: req.user 
        });
    } catch (error) {
        console.error("Error fetching songs:", error);
        return res.render("homepage", { 
            songs: [],
            user: req.user 
        });
    }
});

app.use('/user', userRoute);

app.post('/upload', async (req, res, next) => {
    if (!req.user) {
        return res.status(401).render('signin', {
            error: "Please login first to upload songs",
            user: null
        });
    }
    next();
}, upload.single('musicFile'), async (req, res) => {
    console.log("Text Fields:", req.body);
    console.log("File Info:", req.file);

    try {
        if (!req.file) {
            return res.status(400).send("No file was uploaded.");
        }

        console.log("Uploading to Cloudinary...");
        
        const { artistName, trackName, albumName } = req.body;

        const result = await cloudinary.uploader.upload(req.file.path, {
            resource_type: "video", 
            public_id: `music-verse/${artistName}/${trackName}-${Date.now()}`,
            tags: [artistName, trackName, albumName]
        });
        
        console.log("Cloudinary Upload Successful:", result.secure_url);

        fs.unlinkSync(req.file.path);
        console.log("Temporary file deleted.");

        const newSong = new Song({
            artistName: artistName,
            trackName: trackName,
            albumName: albumName,
            songUrl: result.secure_url,
            publicId: result.public_id,
            uploadedBy: req.user._id 
        });

        await newSong.save();
        console.log("Song metadata saved to MongoDB!");

        return res.redirect("/");

    } catch (error) {
        console.error("Error during upload:", error);
        
        if (req.file) {
            try {
                fs.unlinkSync(req.file.path);
                console.log("Temporary file deleted after error.");
            } catch (e) {
                console.error("Error deleting temp file after failed upload:", e);
            }
        }
        
        return res.status(500).send("Upload failed.");
    }
});

app.listen(PORT, () => console.log(`Server Started at PORT: ${PORT}`));


