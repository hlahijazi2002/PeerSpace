import mongoose from "mongoose";

const connectDB = async () => {
  try {
    mongoose.connection.on("connected", () =>
      console.log("Database connected"),
    );
    await mongoose.connect(`${process.env.MONGO_URL}/peerspace`);
  } catch (error) {
    console.log(error.message);
  }
};

export default connectDB;
