const User = require("../models/User");
const Order = require("../models/Order");

// Dashboard Statistics
exports.states = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });

    const orders = await Order.find()
      .select("amount status createdAt")
      .lean();

    const now = new Date();

    const startThisMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

    const startNextMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1
    );

    const startPreviousMonth = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      1
    );

    const current = await Order.aggregate([
      {
        $match: {
          createdAt: {
            $gte: startThisMonth,
            $lt: startNextMonth
          },
          status: { $ne: "cancelled" }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" }
        }
      }
    ]);

    const previous = await Order.aggregate([
      {
        $match: {
          createdAt: {
            $gte: startPreviousMonth,
            $lt: startThisMonth
          },
          status: { $ne: "cancelled" }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" }
        }
      }
    ]);

    const totalorder = orders.map(order => ({
      ...order,
      id: order._id,
      currentmonthsale: current[0]?.total || 0,
      previousmonthsale: previous[0]?.total || 0
    }));

    res.json({
      totalusers: users,
      totalorder
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// Last 6 Months Sales
exports.sales = async (req, res) => {
  try {
    const now = new Date();

    const from = new Date(
      now.getFullYear(),
      now.getMonth() - 5,
      1
    );

    const months = [
      "Jan", "Feb", "Mar", "Apr",
      "May", "Jun", "Jul", "Aug",
      "Sep", "Oct", "Nov", "Dec"
    ];

    const result = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: from },
          status: { $ne: "cancelled" }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" }
          },
          sales: { $sum: "$amount" }
        }
      }
    ]);

    const salesData = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - i,
        1
      );

      const found = result.find(item =>
        item._id.year === date.getFullYear() &&
        item._id.month === date.getMonth() + 1
      );

      salesData.push({
        name: months[date.getMonth()],
        sales: found ? found.sales : 0
      });
    }

    res.json(salesData);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};