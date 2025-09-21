const express = require("express");
require("./config/database");
const app = express();
const profileRoutes = require("./routes/profileRoutes");
app.use(express.json());
app.use(profileRoutes);
const port = process.env.PORT;

app.listen(port, () => {
  console.log(`Server is listening on port: ${port}`);
});
