import mongoose from "mongoose"; export
    const connectDB = async (): Promise<void> => {
        try {
            await mongoose.connect(process.env.MONGODB_URI!);
            console.log("MongoDB Connected Successfully");
        } catch (error) {
            console.error("MongoDB Connection Failed:", error);
            process.exit(1);
        }
    }