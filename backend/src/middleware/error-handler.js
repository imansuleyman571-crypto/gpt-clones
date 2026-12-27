export const errorHandler = (err, req, res, next) => {
  console.error("API Error:", err.message);

  const statusCode = err.status || err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message || "Something went wrong, please try again later.",
  });
};
