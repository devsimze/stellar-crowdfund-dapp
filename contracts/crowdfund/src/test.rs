#![cfg(test)]

use super::*;
use soroban_sdk::testutils::Address as _;
use soroban_sdk::Env;

#[allow(clippy::type_complexity)]
fn setup(
    goal: i128,
) -> (
    Env,
    Address,
    Address,
    Address,
    CrowdfundClient<'static>,
    token::Client<'static>,
) {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let donor = Address::generate(&env);

    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let token_address = sac.address();
    let token_admin_client = token::StellarAssetClient::new(&env, &token_address);
    let token_client = token::Client::new(&env, &token_address);
    token_admin_client.mint(&donor, &10_000);

    let contract_id = env.register(Crowdfund, ());
    let client = CrowdfundClient::new(&env, &contract_id);
    client.initialize(&admin, &token_address, &goal);

    (env, admin, donor, token_address, client, token_client)
}

#[test]
fn test_pledge_updates_total_and_transfers_funds() {
    let (_env, _admin, donor, _token_address, client, token_client) = setup(500);

    let total_after_first = client.pledge(&donor, &300);
    assert_eq!(total_after_first, 300);
    assert_eq!(client.get_total(), 300);
    assert_eq!(client.get_pledged(&donor), 300);
    assert_eq!(token_client.balance(&donor), 10_000 - 300);

    let total_after_second = client.pledge(&donor, &300);
    assert_eq!(total_after_second, 600);
    assert_eq!(client.get_pledged(&donor), 600);
}

#[test]
fn test_withdraw_after_goal_reached() {
    let (_env, admin, donor, _token_address, client, token_client) = setup(500);

    client.pledge(&donor, &600);
    assert_eq!(token_client.balance(&admin), 0);

    client.withdraw();

    assert_eq!(client.get_total(), 0);
    assert_eq!(token_client.balance(&admin), 600);
}

#[test]
#[should_panic(expected = "funding goal not reached")]
fn test_withdraw_before_goal_reached_panics() {
    let (_env, _admin, donor, _token_address, client, _token_client) = setup(500);

    client.pledge(&donor, &100);
    client.withdraw();
}

#[test]
#[should_panic(expected = "amount must be positive")]
fn test_pledge_zero_amount_panics() {
    let (_env, _admin, donor, _token_address, client, _token_client) = setup(500);

    client.pledge(&donor, &0);
}

#[test]
#[should_panic(expected = "already initialized")]
fn test_double_initialize_panics() {
    let (_env, admin, _donor, token_address, client, _token_client) = setup(500);

    client.initialize(&admin, &token_address, &1000);
}
