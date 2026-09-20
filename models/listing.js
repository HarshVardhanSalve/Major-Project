const mongoose = require("mongoose"); // mongoose is a connection between mongodb and nodejs
const Schema = mongoose.Schema;
const Review = require("./reviews.js");

// SCHEMA IS OVERALL STRUCTURE
const listingSchema = new Schema({
    title: {
        type: String,
        required: true,
    },

    description: String,

    image: {
        url: {
            type: String,
            default:
                "https://images.unsplash.com/photo-1625505826533-5c80aca7d157?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTJ8fGdvYXxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60",

            set: (v) =>
                v === ""
                    ? "https://images.unsplash.com/photo-1625505826533-5c80aca7d157?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTJ8fGdvYXxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60"
                    : v,
        },

        filename: String,
    },

    price: Number,

    location: String,

    country: String,

    reviews: [
        {
            type: Schema.Types.ObjectId,
            ref: "Review",
        },
    ],

    owner: {
        type: Schema.Types.ObjectId,
        ref: "User",
    },

    geometry: {
        type: {
            type: String,
            enum: ["Point"],
            required: true,
        },

        coordinates: {
            type: [Number],
            required: true,
        },
    },
});


// ===============================
// DELETE REVIEWS WHEN LISTING DELETED
// ===============================

listingSchema.post("findOneAndDelete", async (listing) => {

    if (listing) {

        await Review.deleteMany({
            _id: { $in: listing.reviews }
        });

    }

});


// ===============================
// DATABASE INDEXES
// ===============================

// 1. Location index
listingSchema.index({
    location: 1
});


// 2. Country index
listingSchema.index({
    country: 1
});


// 3. Price index
listingSchema.index({
    price: 1
});


// 4. Text search index
listingSchema.index({
    title: "text",
    description: "text",
    location: "text",
    country: "text"
});


// ===============================
// MODEL
// ===============================

const Listing = mongoose.model("Listing", listingSchema);

module.exports = Listing;