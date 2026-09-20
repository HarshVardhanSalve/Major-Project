const Listing = require("../models/listing");

const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');

const mapToken = process.env.MAP_TOKEN;

const geocodingClient = mbxGeocoding({
  accessToken: mapToken
});


// ===============================
// INDEX ROUTE + PAGINATION
// ===============================

module.exports.index = async (req, res) => {

  // Search query
  const { q } = req.query;

  // Current page
  const page = parseInt(req.query.page) || 1;

  // Listings per page
  const limit = 6;

  // Calculate how many documents to skip
  const skip = (page - 1) * limit;

  let allListings;
  let totalListings;


  // ===============================
  // SEARCH
  // ===============================

  if (q) {

    // Count total search results
    totalListings = await Listing.countDocuments({
      $text: {
        $search: q
      }
    });

    // Get only listings for current page
    allListings = await Listing.find({
      $text: {
        $search: q
      }
    })
      .skip(skip)
      .limit(limit);

  }


  // ===============================
  // NORMAL LISTINGS
  // ===============================

  else {

    // Count all listings
    totalListings = await Listing.countDocuments({});

    // Get only listings for current page
    allListings = await Listing.find({})
      .skip(skip)
      .limit(limit);

  }


  // Calculate total number of pages
  const totalPages = Math.ceil(totalListings / limit);


  console.log("=================================");
  console.log("📄 PAGINATION");
  console.log("=================================");
  console.log("Current Page:", page);
  console.log("Listings Per Page:", limit);
  console.log("Total Listings:", totalListings);
  console.log("Total Pages:", totalPages);
  console.log("Skipped:", skip);
  console.log("=================================");


  res.render("listings/index.ejs", {

    allListings,

    q,

    page,

    totalPages

  });

};


// ===============================
// NEW LISTING FORM
// ===============================

module.exports.renderNewForm = (req, res) => {

  res.render("listings/new.ejs");

};


// ===============================
// SHOW LISTING
// ===============================

module.exports.showListing = async (req, res) => {

  let { id } = req.params;

  const listing = await Listing.findById(id)
    .populate({
      path: "reviews",
      populate: {
        path: "author",
      },
    })
    .populate("owner");


  if (!listing) {

    req.flash(
      "error",
      "Listing you requested for does not exist!"
    );

    return res.redirect("/listings");

  }


  console.log(listing);

  res.render("listings/show.ejs", {
    listing
  });

};


// ===============================
// CREATE LISTING
// ===============================

module.exports.createListing = async (req, res, next) => {

  let response = await geocodingClient
    .forwardGeocode({

      query: req.body.listing.location,

      limit: 1,

    })
    .send();


  let url = req.file.path;

  let filename = req.file.filename;

  console.log(url, "..", filename);


  const newListing = new Listing(
    req.body.listing
  );


  newListing.owner = req.user._id;

  newListing.image = {
    url,
    filename
  };


  newListing.geometry =
    response.body.features[0].geometry;


  let savedListing =
    await newListing.save();


  console.log(savedListing);


  req.flash(
    "success",
    "NEW LISTING CREATED!"
  );


  res.redirect("/listings");

};


// ===============================
// EDIT FORM
// ===============================

module.exports.renderEditForm = async (req, res) => {

  let { id } = req.params;

  const listing =
    await Listing.findById(id);


  if (!listing) {

    req.flash(
      "error",
      "Listing you requested for does not exist!"
    );

    return res.redirect("/listings");

  }


  let originalImageUrl =
    listing.image.url;


  originalImageUrl =
    originalImageUrl.replace(
      "/upload",
      "/upload/w_250"
    );


  res.render("listings/edit.ejs", {

    listing,

    originalImageUrl

  });

};


// ===============================
// UPDATE LISTING
// ===============================

module.exports.updateListing = async (req, res) => {

  let { id } = req.params;


  let listing =
    await Listing.findByIdAndUpdate(
      id,
      {
        ...req.body.listing
      }
    );


  if (typeof req.file !== "undefined") {

    let url = req.file.path;

    let filename = req.file.filename;


    listing.image = {
      url,
      filename
    };


    await listing.save();

  }


  req.flash(
    "success",
    "LISTING UPDATED!"
  );


  res.redirect(`/listings/${id}`);

};


// ===============================
// DELETE LISTING
// ===============================

module.exports.destroyListing = async (req, res) => {

  let { id } = req.params;


  let deletedListing =
    await Listing.findByIdAndDelete(id);


  console.log(deletedListing);


  req.flash(
    "success",
    "Listing Deleted"
  );


  res.redirect("/listings");

};