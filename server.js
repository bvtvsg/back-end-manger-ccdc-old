const mongoose = require('mongoose')
const express = require('express')
const cors = require('cors')
require('dotenv').config();

const userRouter = require('./routers/auth.router');
const branchRouter =  require('./routers/branch.router');
const employeeRouter = require('./routers/employee.router');
const departmentRouter = require('./routers/department.router');
const positionRouter = require('./routers/positionRouter');
const toolRouter = require('./routers/tool.router');
const categoryRouter = require('./routers/category.router');
const toolHistoryRouter = require('./routers/toolHistory.router');
const subToolRouter = require('./routers/subTool.router');
const componentRouter = require('./routers/conponent.router');
const componentHistoryRouter = require('./routers/componentHistory.router');

const app = express();

const PORT = 3001;
const MONGODB_URI = process.env.MONGODB_URL

app.use(cors());
app.use(express.json());

app.use('/api/auth', userRouter);
app.use('/api/branches', branchRouter);
app.use('/api/employees', employeeRouter);
app.use('/api/departments', departmentRouter);
app.use('/api/positions', positionRouter);
app.use('/api/tools', toolRouter);
app.use('/api/category', categoryRouter);
app.use('/api/tool-history', toolHistoryRouter);
app.use('/api/sub-tool', subToolRouter);
app.use('/api/components', componentRouter);
app.use('/api/component-history', componentHistoryRouter);
mongoose.connect(MONGODB_URI)
    .then(() => {
        console.log('✅ Đã kết nối MongoDB thành công')
        app.listen(PORT, () => {
            console.log(`CONNECTED && Listing on http://localhost:${PORT}`)
        })
    })
    .catch(err => console.error('❌ Lỗi kết nối MongoDB:', err));