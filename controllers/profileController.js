const profileModel = require("../models/profileModel");
const cloudinary = require("../config/cloudinary");
const fs = require("fs");

exports.addProfile = async (req, res) => {
  try {
    const { firstName, lastName, email } = req.body;
    const { displayPicture, gallery } = req.files;

    // check for existing profile
    const existing = await profileModel.findOne({ email: email.toLowerCase() });
    if (existing) {
      // cleanup local files
      if (displayPicture) fs.unlinkSync(displayPicture[0].path);
      if (gallery) {
        for (const file of gallery) fs.unlinkSync(file.path);
      }
      return res.status(400).json({ message: "Profile already exists" });
    }

    // upload display picture
    let dp = null;
    if (displayPicture && displayPicture.length > 0) {
      const dpUpload = await cloudinary.uploader.upload(displayPicture[0].path);
      dp = {
        url: dpUpload.secure_url,
        publicId: dpUpload.public_id,
      };
      fs.unlinkSync(displayPicture[0].path);
    }

    // upload gallery images
    const galleryArr = [];
    if (gallery && gallery.length > 0) {
      for (const img of gallery) {
        const result = await cloudinary.uploader.upload(img.path);
        galleryArr.push({ url: result.secure_url, publicId: result.public_id });
        fs.unlinkSync(img.path);
      }
    }

    const profile = new profileModel({
      firstName,
      lastName,
      email: email.toLowerCase(),
      displayPicture: dp,
      gallery: galleryArr,
    });

    await profile.save();

    res.status(201).json({
      message: "Profile created successfully",
      data: profile,
    });
  } catch (err) {
    // cleanup local files if any remain
    if (req.files?.displayPicture) {
      fs.unlinkSync(req.files.displayPicture[0].path);
    }
    if (req.files?.gallery) {
      for (const file of req.files.gallery) fs.unlinkSync(file.path);
    }
    res.status(500).json({ message: err.message });
  }
};

exports.getAllProfiles = async (req, res) => {
  try {
    const profiles = await profileModel.find();
    res.status(200).json({ message: "Profiles retrieved", data: profiles });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getOneProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const profile = await profileModel.findById(id);
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }
    res.status(200).json({ message: "Profile retrieved", data: profile });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const { firstName, lastName, email } = req.body;
    const { displayPicture, gallery } = req.files;

    const profile = await profileModel.findById(id);
    if (!profile) {
      if (displayPicture) fs.unlinkSync(displayPicture[0].path);
      if (gallery) {
        for (const file of gallery) fs.unlinkSync(file.path);
      }
      return res.status(404).json({ message: "Profile not found" });
    }

    // update display picture
    let dp = profile.displayPicture;
    if (displayPicture && displayPicture.length > 0) {
      if (profile.displayPicture?.publicId) {
        await cloudinary.uploader.destroy(profile.displayPicture.publicId);
      }
      const dpUpload = await cloudinary.uploader.upload(displayPicture[0].path);
      dp = {
        url: dpUpload.secure_url,
        publicId: dpUpload.public_id,
      };
      fs.unlinkSync(displayPicture[0].path);
    }

    // update gallery (replace all)
    let galleryArr = profile.gallery;
    if (gallery && gallery.length > 0) {
      // delete old images
      const oldIds = profile.gallery.map((img) => img.publicId);
      if (oldIds.length > 0) {
        await cloudinary.api.delete_resources(oldIds);
      }
      // upload new ones
      galleryArr = [];
      for (const img of gallery) {
        const result = await cloudinary.uploader.upload(img.path);
        galleryArr.push({ url: result.secure_url, publicId: result.public_id });
        fs.unlinkSync(img.path);
      }
    }

    const data = {
      firstName: firstName || profile.firstName,
      lastName: lastName || profile.lastName,
      email: email || profile.email,
      displayPicture: dp,
      gallery: galleryArr,
    };

    const updated = await profileModel.findByIdAndUpdate(id, data, {
      new: true,
    });
    res.status(200).json({ message: "Profile updated", data: updated });
  } catch (err) {
    if (req.files?.displayPicture) {
      fs.unlinkSync(req.files.displayPicture[0].path);
    }
    if (req.files?.gallery) {
      for (const file of req.files.gallery) fs.unlinkSync(file.path);
    }
    res.status(500).json({ message: err.message });
  }
};

exports.deleteProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const profile = await profileModel.findByIdAndDelete(id);
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    if (profile.displayPicture?.publicId) {
      await cloudinary.uploader.destroy(profile.displayPicture.publicId);
    }

    if (profile.gallery && profile.gallery.length > 0) {
      const publicIds = profile.gallery.map((img) => img.publicId);
      await cloudinary.api.delete_resources(publicIds);
    }

    res.status(200).json({ message: "Profile deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
