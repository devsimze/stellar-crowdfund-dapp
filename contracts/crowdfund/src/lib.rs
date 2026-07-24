#![no_std]
use soroban_sdk::{contract, contractevent, contractimpl, contracttype, token, Address, Env};

const DAY_IN_LEDGERS: u32 = 17280;
const TTL_EXTEND: u32 = 100 * DAY_IN_LEDGERS;

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    Token,
    Goal,
    Total,
    Pledged(Address),
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Pledge {
    #[topic]
    pub donor: Address,
    pub amount: i128,
    pub total: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Withdraw {
    #[topic]
    pub admin: Address,
    pub total: i128,
}

#[contract]
pub struct Crowdfund;

#[contractimpl]
impl Crowdfund {
    /// Sets up the campaign: `token` is the asset contract pledges are paid in
    /// (the native XLM SAC on testnet), `goal` is the funding target in stroops.
    pub fn initialize(env: Env, admin: Address, token: Address, goal: i128) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("already initialized");
        }
        admin.require_auth();

        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(&DataKey::Goal, &goal);
        env.storage().instance().set(&DataKey::Total, &0i128);
        env.storage().instance().extend_ttl(TTL_EXTEND, TTL_EXTEND);
    }

    /// Pledges `amount` from `donor` to the campaign. Requires the donor's
    /// signature and transfers the funds into the contract immediately.
    pub fn pledge(env: Env, donor: Address, amount: i128) -> i128 {
        if amount <= 0 {
            panic!("amount must be positive");
        }
        donor.require_auth();

        let token_address: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let token_client = token::Client::new(&env, &token_address);
        token_client.transfer(&donor, &env.current_contract_address(), &amount);

        let total: i128 = env.storage().instance().get(&DataKey::Total).unwrap_or(0);
        let new_total = total + amount;
        env.storage().instance().set(&DataKey::Total, &new_total);

        let pledged_key = DataKey::Pledged(donor.clone());
        let previous: i128 = env.storage().persistent().get(&pledged_key).unwrap_or(0);
        let new_pledged = previous + amount;
        env.storage().persistent().set(&pledged_key, &new_pledged);
        env.storage()
            .persistent()
            .extend_ttl(&pledged_key, TTL_EXTEND, TTL_EXTEND);
        env.storage().instance().extend_ttl(TTL_EXTEND, TTL_EXTEND);

        Pledge {
            donor,
            amount,
            total: new_total,
        }
        .publish(&env);

        new_total
    }

    /// Transfers the full raised amount to the admin. Only callable by the
    /// admin, and only once the funding goal has been met.
    pub fn withdraw(env: Env) {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();

        let total: i128 = env.storage().instance().get(&DataKey::Total).unwrap_or(0);
        let goal: i128 = env.storage().instance().get(&DataKey::Goal).unwrap();
        if total < goal {
            panic!("funding goal not reached");
        }

        let token_address: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let token_client = token::Client::new(&env, &token_address);
        token_client.transfer(&env.current_contract_address(), &admin, &total);

        env.storage().instance().set(&DataKey::Total, &0i128);
        Withdraw { admin, total }.publish(&env);
    }

    pub fn get_goal(env: Env) -> i128 {
        env.storage().instance().get(&DataKey::Goal).unwrap_or(0)
    }

    pub fn get_total(env: Env) -> i128 {
        env.storage().instance().get(&DataKey::Total).unwrap_or(0)
    }

    pub fn get_pledged(env: Env, donor: Address) -> i128 {
        env.storage()
            .persistent()
            .get(&DataKey::Pledged(donor))
            .unwrap_or(0)
    }
}

mod test;
