const { Router }= require("express");
const User = require('../models/user');

const router = Router();

router.get("/signin",(req,res) => {
    return res.render("signin", {
        user: req.user,
        error: null
    });
});

router.get("/signup", (req,res) =>{
    return res.render("signup", {
        user: req.user,
        error: null
    });
});

router.post("/signin", async (req ,res) =>{
    const { email, password } = req.body;

  try {
    const token = await User.matchPasswordAndGenerateToken(email, password);
    
    return res.cookie("token", token).redirect("/");
  } catch (error) {
    return res.render("signin", {
      error: "Incorrect Email or Password",
      user: null
    });
  }
});

router.get('/logout', (req, res) =>{
  res.clearCookie('token').redirect("/");
});

router.post('/signup',async (req,res) =>{
    const { fullName, email, password } = req.body;
    
    try {
        await User.create({
            fullName,
            email,
            password,
        });
        return res.redirect("/user/signin");
    } catch (error) {
        return res.render("signup", {
            error: error.message || "Registration failed. Email or name might already be taken.",
            user: null
        });
    }
});

module.exports = router;


