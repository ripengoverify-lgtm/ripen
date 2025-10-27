// Backend API endpoints
export const ENDPOINTS = {
    // User endpoints
    LOGIN: 'https://harvesttogo.is-great.org/back/login.php',
    REGISTER: 'https://harvesttogo.is-great.org/back/register.php',
    RESET_PASSWORD: 'https://harvesttogo.is-great.org/back/reset_password.php',
    UPDATE_USER: 'https://harvesttogo.is-great.org/back/update_user.php',
    DELETE_USER: 'https://harvesttogo.is-great.org/back/delete_user.php',
    GET_USER: 'https://harvesttogo.is-great.org/back/get_user.php',

    // Batch endpoints
    ADD_BATCH: 'https://harvesttogo.is-great.org/back/add/add_batch.php',
    GET_BATCH: 'https://harvesttogo.is-great.org/back/get/get_batch.php',
    DELETE_BATCH: 'https://harvesttogo.is-great.org/back/delete/delete_batch.php',
    EDIT_BATCH: 'https://harvesttogo.is-great.org/back/edit/edit_batch.php',
    LOCK_BATCH: 'https://harvesttogo.is-great.org/back/edit/lock_batch.php',
    GET_BATCH_TREE_COUNT: 'https://harvesttogo.is-great.org/back/get/batch_helper.php',

    // Income endpoints
    ADD_INCOME: 'https://harvesttogo.is-great.org/back/add/add_income.php',
    GET_INCOMES: 'https://harvesttogo.is-great.org/back/get/get_incomes.php',
    EDIT_INCOME: 'https://harvesttogo.is-great.org/back/edit/edit_income.php',
    DELETE_INCOME: 'https://harvesttogo.is-great.org/back/delete/delete_income.php',

    // Harvest trends
    GET_HARVEST_TRENDS: 'https://harvesttogo.is-great.org/back/get/get_harvest_trends.php',
    
    // Shot statistics
    GET_SHOT_STATISTICS: 'https://harvesttogo.is-great.org/back/get/get_shot_statistics.php',
};