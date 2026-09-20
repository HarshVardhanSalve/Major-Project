const express = require("express");

const router = express.Router();

const wrapAsync = require("../utils/wrapAsync.js");

const ExpressError = require("../utils/ExpressError.js");

const { listingSchema } = require("../schema.js");

const Listing = require("../models/listing.js");

const { isLoggedIn, isOwner } = require("../middleware.js");

const listingController = require("../contollers/listings.js");

const multer = require("multer");

const { storage } = require("../cloudConfig.js");

const upload = multer({ storage });


// ===============================
// VALIDATE LISTING
// ===============================

const validateListing = (req, res, next) => {

    console.log("➡️ Joi validation started");

    let { error } = listingSchema.validate(req.body);

    if (error) {

        console.log("❌ Joi validation failed");

        let errMsg = error.details
            .map((el) => el.message)
            .join(",");

        throw new ExpressError(400, errMsg);

    } else {

        console.log("✅ Joi validation passed");

        next();

    }
};


// ===============================
// LISTING ROUTES
// ===============================

router.route("/")

    // ===========================
    // INDEX ROUTE
    // ===========================

    .get(
        wrapAsync(listingController.index)
    )


    // ===========================
    // CREATE LISTING
    // ===========================

    .post(

        // STEP 1
        (req, res, next) => {

            console.log("");
            console.log("=================================");
            console.log("🚀 POST /listings received");
            console.log("=================================");

            console.log("➡️ 1. Request reached listing route");

            next();

        },


        // STEP 2
        isLoggedIn,


        // STEP 2 SUCCESS
        (req, res, next) => {

            console.log("✅ 2. isLoggedIn passed");

            console.log("Current user:");
            console.log(req.user);

            next();

        },


        // ===========================
        // STEP 3
        // MULTER + CLOUDINARY
        // ===========================

        (req, res, next) => {

            console.log("➡️ 3. Starting Multer upload...");

            upload.single("listing[image]")(req, res, (err) => {

                if (err) {

                    console.log("");
                    console.log("❌❌❌ MULTER / CLOUDINARY ERROR ❌❌❌");
                    console.log(err);
                    console.log("=================================");
                    
                    return next(err);
                }


                console.log("✅ 3. Multer passed");


                console.log("Uploaded file:");

                console.log(req.file);


                console.log("Request body:");

                console.log(req.body);


                next();

            });

        },


        // ===========================
        // STEP 4
        // JOI VALIDATION
        // ===========================

        validateListing,


        // ===========================
        // STEP 5
        // CONTROLLER
        // ===========================

        (req, res, next) => {

            console.log("➡️ 4. Reached createListing controller");

            next();

        },


        wrapAsync(listingController.createListing)

    );


// ===============================
// NEW LISTING FORM
// ===============================

router.get(
    "/new",
    isLoggedIn,
    listingController.renderNewForm
);


// ===============================
// SHOW / UPDATE / DELETE
// ===============================

router.route("/:id")

    // SHOW LISTING
    .get(
        wrapAsync(listingController.showListing)
    )


    // UPDATE LISTING
    .put(
        isLoggedIn,
        isOwner,
        upload.single("listing[image]"),
        validateListing,
        wrapAsync(listingController.updateListing)
    )


    // DELETE LISTING
    .delete(
        isLoggedIn,
        isOwner,
        wrapAsync(listingController.destroyListing)
    );


// ===============================
// EDIT ROUTE
// ===============================

router.get(
    "/:id/edit",
    isLoggedIn,
    isOwner,
    wrapAsync(listingController.renderEditForm)
);


module.exports = router;