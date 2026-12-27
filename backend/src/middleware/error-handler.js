export const errorHandler = (err, req, res, next) => {
  // Print the error to your terminal
  console.log("🚨 THE EXACT ERROR IS:", err.message);
  console.log("🚨 FULL ERROR DETAILS:", err);

  return res.status(err.status || 500).json({
    status: false,
    message: err.message || "Something went wrong try again later",
  });
};
